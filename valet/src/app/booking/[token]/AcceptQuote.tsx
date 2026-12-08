"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import SlotPicker from "@/components/SlotPicker";

export default function AcceptQuote({ token, proposed, proposedLabel }: { token: string; proposed: string | null; proposedLabel: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pick, setPick] = useState(!proposed);
  const [start, setStart] = useState<string | null>(null);

  async function accept(chosen?: string) {
    setBusy(true);
    setError("");
    const res = await fetch("/api/bookings/accept", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, start: chosen }) });
    const j = await res.json();
    setBusy(false);
    if (!res.ok) {
      setError(j.error);
      if (j.slotTaken) setPick(true);
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-4">
      {!pick ? (
        <>
          <p className="text-sm">Proposed time: <b>{proposedLabel}</b> (UK time)</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button className="btn-primary" disabled={busy} onClick={() => accept()}>{busy ? "Booking…" : "Accept quote & book this time"}</button>
            <button className="btn-secondary" onClick={() => setPick(true)}>Choose a different time</button>
          </div>
        </>
      ) : (
        <>
          <p className="mb-3 text-sm font-semibold">Choose a time that suits you:</p>
          <SlotPicker query={`token=${token}`} value={start} onChange={setStart} />
          <button className="btn-primary mt-4 w-full" disabled={!start || busy} onClick={() => start && accept(start)}>{busy ? "Booking…" : "Accept quote & book"}</button>
        </>
      )}
      {error && <p className="mt-3 text-sm font-semibold text-red-600">{error}</p>}
    </div>
  );
}
