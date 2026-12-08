"use client";
import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Combobox from "@/components/Combobox";
import SlotPicker, { ukLong } from "@/components/SlotPicker";
import { MAKES, VEHICLES, yearsFor } from "@/data/vehicles";

export type PublicService = { id: string; name: string; description: string; pricePence: number | null; durationMins: number; isWrap: boolean };

const STEPS = ["Your car", "Services", "Photos", "Date & time", "Your details"];
const WRAP_FINISHES = ["Gloss", "Satin", "Matte", "Metallic", "Colour shift / flip", "Chrome", "Carbon fibre", "Clear paint protection film (PPF)", "Not sure yet"];
const WRAP_PARTS = ["Full car", "Roof", "Bonnet", "Boot / tailgate", "Wing mirrors", "Front bumper", "Rear bumper", "Doors", "Side skirts", "Spoiler", "Pillars", "Chrome delete / trim", "Grille", "Wheels / calipers", "Interior trim", "Other (see notes)"];
const PHOTO_LABELS = ["Front", "Back", "Left side", "Right side", "Area to work on", "Interior", "Other"];

const money = (p: number | null) => (p == null ? "Request a quote" : "£" + (p % 100 ? (p / 100).toFixed(2) : p / 100));
const dur = (m: number) => { const h = Math.floor(m / 60), r = m % 60; return h && r ? `${h} hr ${r} min` : h ? `${h} hr${h > 1 ? "s" : ""}` : `${r} min`; };

type Photo = { localId: string; preview: string; filename: string; contentType: string; key?: string; status: "uploading" | "done" | "error"; label: string };

async function compress(file: File): Promise<Blob> {
  try {
    if (!file.type.startsWith("image/") || file.size < 600_000) return file;
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 2048 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
    return blob && blob.size < file.size ? blob : file;
  } catch {
    return file; // e.g. HEIC in a browser that can't decode it: upload as-is
  }
}

export default function BookingForm({ services }: { services: PublicService[] }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");

  // 1. vehicle
  const [manual, setManual] = useState(false);
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [reg, setReg] = useState("");

  // 2. services
  const [selected, setSelected] = useState<string[]>([]);
  const [wrapColour, setWrapColour] = useState("");
  const [wrapFinish, setWrapFinish] = useState("");
  const [wrapParts, setWrapParts] = useState<string[]>([]);
  const [notes, setNotes] = useState("");

  // 3. photos
  const [photos, setPhotos] = useState<Photo[]>([]);
  const uploadSession = useRef<string | undefined>(undefined);
  const fileInput = useRef<HTMLInputElement>(null);

  // 4. time
  const [start, setStart] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // 5. details
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);

  const chosen = services.filter((s) => selected.includes(s.id));
  const isQuote = chosen.some((s) => s.pricePence == null);
  const hasWrap = chosen.some((s) => s.isWrap);
  const totalMins = chosen.reduce((a, s) => a + s.durationMins, 0);
  const totalPrice = isQuote ? null : chosen.reduce((a, s) => a + (s.pricePence ?? 0), 0);
  const models = useMemo(() => (VEHICLES[make] || []).map((m) => m.name), [make]);
  const years = useMemo(() => (make && model ? yearsFor(make, model) : []), [make, model]);

  const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    const room = 15 - photos.length;
    const list = Array.from(files).filter((f) => f.type.startsWith("image/") || /\.(heic|heif)$/i.test(f.name)).slice(0, room);
    if (!list.length) return;
    const defaultLabel = (i: number) => PHOTO_LABELS[Math.min(photos.length + i, 4)];
    const items: Photo[] = list.map((f, i) => ({ localId: crypto.randomUUID(), preview: URL.createObjectURL(f), filename: f.name, contentType: "image/jpeg", status: "uploading", label: defaultLabel(i) }));
    setPhotos((p) => [...p, ...items]);

    const blobs = await Promise.all(list.map(compress));
    const types = blobs.map((b, i) => b.type || list[i].type || "image/jpeg");
    try {
      const res = await fetch("/api/uploads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ types, sessionId: uploadSession.current }) });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      uploadSession.current = j.sessionId;
      await Promise.all(
        j.items.map(async (it: { key: string; uploadUrl: string }, i: number) => {
          const up = await fetch(it.uploadUrl, { method: "PUT", headers: { "Content-Type": types[i] }, body: blobs[i] });
          setPhotos((p) => p.map((x) => (x.localId === items[i].localId ? { ...x, key: it.key, contentType: types[i], status: up.ok ? "done" : "error" } : x)));
        }),
      );
    } catch {
      setPhotos((p) => p.map((x) => (items.some((it) => it.localId === x.localId) ? { ...x, status: "error" } : x)));
    }
  }

  function validate(s: number): string {
    if (s === 0) {
      if (!make.trim() || !model.trim() || !year.trim()) return "Please choose your car's make, model and year.";
    }
    if (s === 1) {
      if (!selected.length) return "Please choose at least one service.";
      if (hasWrap && !wrapParts.length) return "Please tell us which parts of the car you'd like wrapped.";
    }
    if (s === 2) {
      if (photos.some((p) => p.status === "uploading")) return "Please wait for your photos to finish uploading.";
      if (photos.some((p) => p.status === "error")) return "Some photos failed to upload. Remove them (✕) and try again.";
    }
    if (s === 3 && !start) return isQuote ? "Please choose your preferred date and time." : "Please choose a date and time.";
    if (s === 4) {
      if (name.trim().length < 2) return "Please enter your name.";
      if (!/^\S+@\S+\.\S+$/.test(email.trim())) return "Please enter a valid email address.";
      if (phone.replace(/\D/g, "").length < 10) return "Please enter a valid phone number.";
    }
    return "";
  }

  function next() {
    const e = validate(step);
    setError(e);
    if (e) setTimeout(() => document.querySelector("p[role=alert]")?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
    if (!e) { setStep(step + 1); window.scrollTo({ top: 0, behavior: "smooth" }); }
  }
  function back() { setError(""); setStep(step - 1); window.scrollTo({ top: 0, behavior: "smooth" }); }

  async function submit() {
    const e = validate(4);
    setError(e);
    if (e) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicle: { make, model, year, manual, reg },
          serviceIds: selected,
          wrap: { colour: wrapColour, finish: wrapFinish, parts: wrapParts },
          notes,
          photos: photos.filter((p) => p.key).map((p) => ({ key: p.key, filename: p.filename, contentType: p.contentType, label: p.label })),
          start,
          customer: { name, email, phone },
          website,
        }),
      });
      const j = await res.json();
      if (!res.ok) {
        if (j.slotTaken) { setStart(null); setRefreshKey((k) => k + 1); setStep(3); }
        throw new Error(j.error || "Something went wrong");
      }
      router.push(`/booking/${j.token}?new=1`);
    } catch (err) {
      setError((err as Error).message);
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 pb-32 pt-6">
      {/* progress */}
      <ol className="mb-6 flex items-center gap-1.5" aria-label="Booking progress">
        {STEPS.map((s, i) => (
          <li key={s} className="flex-1">
            <div className={`h-1.5 rounded-full ${i <= step ? "bg-brand" : "bg-slate-200"}`} />
            <div className={`mt-1.5 hidden text-xs font-semibold sm:block ${i === step ? "text-brand" : "text-slate-400"}`}>{s}</div>
          </li>
        ))}
      </ol>
      <p className="mb-1 text-sm font-semibold text-brand">Step {step + 1} of {STEPS.length}</p>

      {step === 0 && (
        <section>
          <h1 className="mb-1 text-2xl font-bold">Choose your car</h1>
          <p className="mb-5 text-slate-600">Start typing to search.</p>
          {!manual ? (
            <div className="space-y-4">
              <Combobox label="Make" options={MAKES} value={make} onChange={(v) => { setMake(v); setModel(""); setYear(""); }} placeholder="e.g. Volkswagen" />
              <Combobox label="Model" options={models} value={model} onChange={(v) => { setModel(v); setYear(""); }} placeholder={make ? "e.g. Golf" : "Choose a make first"} disabled={!make} />
              <Combobox label="Year" options={years} value={year} onChange={setYear} placeholder={model ? "e.g. 2018" : "Choose a model first"} disabled={!model} />
              <button type="button" className="text-sm font-semibold text-brand underline" onClick={() => { setManual(true); setMake(""); setModel(""); setYear(""); }}>
                Can&apos;t find your car? Enter it manually
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div><label htmlFor="f1" className="label">Make</label><input id="f1" className="input" value={make} onChange={(e) => setMake(e.target.value)} placeholder="e.g. Triumph" /></div>
              <div><label htmlFor="f2" className="label">Model</label><input id="f2" className="input" value={model} onChange={(e) => setModel(e.target.value)} placeholder="e.g. Stag" /></div>
              <div><label htmlFor="f3" className="label">Year</label><input id="f3" className="input" inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value)} placeholder="e.g. 1973" /></div>
              <button type="button" className="text-sm font-semibold text-brand underline" onClick={() => { setManual(false); setMake(""); setModel(""); setYear(""); }}>
                ← Back to the list
              </button>
            </div>
          )}
          <div className="mt-4"><label htmlFor="f4" className="label">Registration (optional)</label><input id="f4" className="input uppercase" value={reg} onChange={(e) => setReg(e.target.value)} placeholder="e.g. AB12 CDE" maxLength={10} /></div>
        </section>
      )}

      {step === 1 && (
        <section>
          <h1 className="mb-1 text-2xl font-bold">What would you like done?</h1>
          <p className="mb-5 text-slate-600">Choose as many as you like.</p>
          <div className="space-y-3">
            {services.map((s) => {
              const on = selected.includes(s.id);
              return (
                <label key={s.id} className={`card flex cursor-pointer items-start gap-3 !p-4 transition ${on ? "border-brand ring-2 ring-blue-200" : ""}`}>
                  <input type="checkbox" className="mt-1 h-5 w-5 accent-brand" checked={on} onChange={() => setSelected(toggle(selected, s.id))} />
                  <div className="flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-bold">{s.name}</span>
                      <span className={`text-sm font-bold ${s.pricePence == null ? "text-amber-700" : "text-brand"}`}>{money(s.pricePence)}</span>
                    </div>
                    {s.description && <p className="text-sm text-slate-600">{s.description}</p>}
                    <p className="mt-1 text-xs text-slate-500">Approx. {dur(s.durationMins)}</p>
                  </div>
                </label>
              );
            })}
          </div>

          {hasWrap && (
            <div className="card mt-5 space-y-4 border-blue-200 bg-blue-50/40">
              <h2 className="font-bold">Wrap details</h2>
              <div><label htmlFor="f5" className="label">Preferred colour</label><input id="f5" className="input" value={wrapColour} onChange={(e) => setWrapColour(e.target.value)} placeholder="e.g. Nardo grey, or a brand/code if you know it" /></div>
              <div>
                <label htmlFor="f6" className="label">Finish</label><select id="f6" className="input" value={wrapFinish} onChange={(e) => setWrapFinish(e.target.value)}>
                  <option value="">Choose a finish…</option>
                  {WRAP_FINISHES.map((f) => <option key={f}>{f}</option>)}
                </select>
              </div>
              <div>
                <span className="label">Parts to wrap</span>
                <div className="flex flex-wrap gap-2">
                  {WRAP_PARTS.map((p) => (
                    <button type="button" key={p} onClick={() => setWrapParts(toggle(wrapParts, p))}
                      className={`rounded-full border px-3 py-2 text-sm font-medium ${wrapParts.includes(p) ? "border-brand bg-brand text-white" : "border-slate-300 bg-white"}`}>
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="mt-5"><label htmlFor="f7" className="label">Anything else we should know? (optional)</label><textarea id="f7" className="input min-h-28" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="e.g. scratches on the rear bumper, dog hair in the boot, parking info…" />
          </div>
          {chosen.length > 0 && (
            <div className="mt-5 rounded-xl bg-slate-100 p-4 text-sm">
              <div className="flex justify-between"><span>Estimated time</span><b>{dur(totalMins)}</b></div>
              <div className="flex justify-between"><span>Total</span><b>{isQuote ? "Quote needed" : money(totalPrice)}</b></div>
              {isQuote && <p className="mt-2 text-amber-800">One or more of these needs a quote, so we&apos;ll review your photos and confirm a price and time with you.</p>}
            </div>
          )}
        </section>
      )}

      {step === 2 && (
        <section>
          <h1 className="mb-1 text-2xl font-bold">Upload photos of your car</h1>
          <p className="mb-4 text-slate-600">
            Please add clear photos of the <b>front, back and both sides</b>, plus close-ups of any areas you&apos;d like us to work on. Up to 15 photos.
          </p>
          <input ref={fileInput} type="file" accept="image/*,.heic,.heif" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
          <button type="button" className="flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white px-4 py-10 text-center hover:border-brand"
            onClick={() => fileInput.current?.click()} disabled={photos.length >= 15}>
            <span className="text-3xl">📷</span>
            <span className="mt-2 font-semibold">Take or choose photos</span>
            <span className="text-sm text-slate-500">From your phone camera, gallery or computer</span>
          </button>
          {photos.length > 0 && (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {photos.map((p) => (
                <div key={p.localId} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <div className="relative aspect-[4/3] bg-slate-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.preview} alt="" className="h-full w-full object-cover" />
                    {p.status === "uploading" && <div className="absolute inset-0 flex items-center justify-center bg-white/60 text-sm font-semibold">Uploading…</div>}
                    {p.status === "error" && <div className="absolute inset-0 flex items-center justify-center bg-red-50/80 text-sm font-semibold text-red-700">Upload failed</div>}
                    {p.status === "done" && <span className="absolute left-2 top-2 rounded-full bg-green-600 px-2 text-xs font-bold text-white">✓</span>}
                    <button type="button" aria-label="Remove photo" onClick={() => setPhotos(photos.filter((x) => x.localId !== p.localId))}
                      className="absolute right-2 top-2 h-7 w-7 rounded-full bg-black/60 text-sm text-white">✕</button>
                  </div>
                  <select className="w-full border-t border-slate-200 px-2 py-2 text-sm" value={p.label} onChange={(e) => setPhotos(photos.map((x) => (x.localId === p.localId ? { ...x, label: e.target.value } : x)))}>
                    {PHOTO_LABELS.map((l) => <option key={l}>{l}</option>)}
                  </select>
                </div>
              ))}
            </div>
          )}
          {photos.length === 0 && <p className="mt-3 text-sm text-slate-500">Photos help us give you an accurate price. You can skip this step, but we may ask for them later.</p>}
        </section>
      )}

      {step === 3 && (
        <section>
          <h1 className="mb-1 text-2xl font-bold">{isQuote ? "Choose your preferred date" : "Pick a date and time"}</h1>
          {isQuote ? (
            <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
              <b>Pending approval:</b> this job needs a quote, so your chosen time is a <b>request</b>. We&apos;ll confirm the price and time with you before it&apos;s booked in.
            </div>
          ) : (
            <p className="mb-5 text-slate-600">Only times that fit your {dur(totalMins)} job are shown. Your booking is confirmed straight away.</p>
          )}
          <SlotPicker query={`services=${selected.join(",")}`} value={start} onChange={setStart} refreshKey={refreshKey} />
          {start && <p className="mt-4 rounded-xl bg-blue-50 p-3 text-sm font-semibold text-brand">Selected: {ukLong(start)}</p>}
        </section>
      )}

      {step === 4 && (
        <section>
          <h1 className="mb-5 text-2xl font-bold">Your details</h1>
          <div className="space-y-4">
            <div><label htmlFor="f8" className="label">Full name</label><input id="f8" className="input" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div><label htmlFor="f9" className="label">Email</label><input id="f9" className="input" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div><label htmlFor="f10" className="label">Phone</label><input id="f10" className="input" type="tel" autoComplete="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="07…" /></div>
            <input className="hidden" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} aria-hidden />
          </div>

          <h2 className="mb-3 mt-8 text-xl font-bold">Check your {isQuote ? "quote request" : "booking"}</h2>
          <dl className="card divide-y divide-slate-100 !p-0 text-sm">
            {[
              ["Car", `${year} ${make} ${model}${reg ? ` (${reg.toUpperCase()})` : ""}`, 0],
              ["Services", chosen.map((s) => `${s.name} – ${money(s.pricePence)}`).join("\n"), 1],
              ...(hasWrap ? [["Wrap", [wrapColour && `Colour: ${wrapColour}`, wrapFinish && `Finish: ${wrapFinish}`, `Parts: ${wrapParts.join(", ")}`].filter(Boolean).join("\n"), 1] as const] : []),
              ...(notes ? [["Notes", notes, 1] as const] : []),
              ["Photos", `${photos.filter((p) => p.status === "done").length} uploaded`, 2],
              [isQuote ? "Preferred time" : "Time", start ? ukLong(start) + (isQuote ? "\n(pending approval)" : "") : "", 3],
              ["Total", isQuote ? "To be quoted" : money(totalPrice), 1],
            ].map(([k, v, s]) => (
              <div key={k as string} className="flex gap-3 px-4 py-3">
                <dt className="w-28 shrink-0 text-slate-500">{k}</dt>
                <dd className="flex-1 whitespace-pre-line font-medium">{v}</dd>
                <button type="button" className="text-xs font-semibold text-brand" onClick={() => setStep(s as number)}>Edit</button>
              </div>
            ))}
          </dl>
        </section>
      )}

      {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}

      {/* sticky nav for thumbs */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/95 p-3 backdrop-blur">
        <div className="mx-auto flex max-w-2xl gap-3">
          {step > 0 && <button type="button" className="btn-secondary flex-1" onClick={back} disabled={submitting}>Back</button>}
          {step < 4 ? (
            <button type="button" className="btn-primary flex-[2]" onClick={next}>Continue</button>
          ) : (
            <button type="button" className="btn-primary flex-[2]" onClick={submit} disabled={submitting}>
              {submitting ? "Sending…" : isQuote ? "Send quote request" : "Confirm booking"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
