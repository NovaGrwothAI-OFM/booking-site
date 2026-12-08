import { prisma } from "@/lib/db";
import { getSettings, WorkingHours } from "@/lib/availability";
import { addBlock, deleteBlock, saveSettings } from "../../actions";
import Flash from "@/components/Flash";
import { fmtRange } from "@/lib/time";

export const dynamic = "force-dynamic";
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default async function Availability({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const flash = await searchParams;
  const s = await getSettings();
  const hours = s.workingHours as WorkingHours;
  const blocks = await prisma.blockedTime.findMany({ where: { end: { gte: new Date() } }, orderBy: { start: "asc" } });
  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">Availability</h1>
      <Flash {...flash} />

      <form action={saveSettings} className="card space-y-5">
        <div>
          <h2 className="font-bold">Working hours (UK time)</h2>
          <p className="text-sm text-slate-500">Untick a day to close it every week.</p>
        </div>
        <div className="space-y-2">
          {DAYS.map((d, i) => {
            const h = hours[String(i + 1)];
            return (
              <div key={d} className="flex flex-wrap items-center gap-3">
                <label className="flex w-32 items-center gap-2 font-semibold"><input type="checkbox" name={`on_${i + 1}`} defaultChecked={!!h} className="h-4 w-4" /> {d}</label>
                <input type="time" name={`open_${i + 1}`} defaultValue={h?.open ?? "09:00"} className="input !w-32 !py-2" />
                <span>to</span>
                <input type="time" name={`close_${i + 1}`} defaultValue={h?.close ?? "17:00"} className="input !w-32 !py-2" />
              </div>
            );
          })}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Start times every (minutes)</label><input name="slotIntervalMins" type="number" min={15} step={15} className="input" defaultValue={s.slotIntervalMins} /></div>
          <div><label className="label">Minimum notice (hours)</label><input name="minNoticeHours" type="number" min={0} className="input" defaultValue={s.minNoticeHours} /></div>
          <div><label className="label">How far ahead customers can book (days)</label><input name="maxAdvanceDays" type="number" min={1} className="input" defaultValue={s.maxAdvanceDays} /></div>
          <div><label className="label">Gap between jobs (minutes)</label><input name="bufferMins" type="number" min={0} step={5} className="input" defaultValue={s.bufferMins} /></div>
        </div>
        <button className="btn-primary">Save availability</button>
      </form>

      <section className="card space-y-4">
        <div>
          <h2 className="font-bold">Block out time / days off</h2>
          <p className="text-sm text-slate-500">Holidays, appointments, or anything else. Customers won&apos;t be offered these times.</p>
        </div>
        <form action={addBlock} className="grid gap-3 sm:grid-cols-4">
          <div><label className="label">From date</label><input type="date" name="fromDate" className="input" required /></div>
          <div><label className="label">To date</label><input type="date" name="toDate" className="input" /></div>
          <div><label className="label">From time</label><input type="time" name="fromTime" className="input" /></div>
          <div><label className="label">To time</label><input type="time" name="toTime" className="input" /></div>
          <label className="flex items-center gap-2 text-sm sm:col-span-4"><input type="checkbox" name="allDay" defaultChecked className="h-4 w-4" /> Whole day(s) – ignore the times</label>
          <div className="sm:col-span-3"><label className="label">Reason (only you see this)</label><input name="reason" className="input" placeholder="e.g. Holiday" /></div>
          <div className="flex items-end"><button className="btn-primary w-full">Block time</button></div>
        </form>
        <div className="divide-y divide-slate-100">
          {blocks.length === 0 && <p className="text-sm text-slate-500">No upcoming blocked time.</p>}
          {blocks.map((b) => (
            <div key={b.id} className="flex items-center justify-between gap-3 py-2 text-sm">
              <div><b>{fmtRange(b.start, b.end)}</b>{b.reason && <span className="text-slate-500"> · {b.reason}</span>}</div>
              <form action={deleteBlock}><input type="hidden" name="id" value={b.id} /><button className="font-semibold text-red-600">Remove</button></form>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
