const MAP: Record<string, [string, string]> = {
  CONFIRMED: ["Confirmed", "bg-green-100 text-green-800"],
  PENDING: ["Pending approval", "bg-amber-100 text-amber-800"],
  QUOTED: ["Quote sent", "bg-blue-100 text-blue-800"],
  CANCELLED: ["Cancelled", "bg-slate-200 text-slate-700"],
  DECLINED: ["Declined", "bg-slate-200 text-slate-700"],
  COMPLETED: ["Completed", "bg-emerald-100 text-emerald-800"],
};
export default function StatusBadge({ status }: { status: string }) {
  const [label, cls] = MAP[status] || [status, "bg-slate-100"];
  return <span className={`badge ${cls}`}>{label}</span>;
}
