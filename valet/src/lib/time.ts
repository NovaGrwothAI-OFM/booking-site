import { DateTime } from "luxon";
import { TZ } from "./config";

export const london = (d: Date | string) =>
  (typeof d === "string" ? DateTime.fromISO(d) : DateTime.fromJSDate(d)).setZone(TZ);

export function fmtDateTime(d: Date | null | undefined) {
  if (!d) return "Not set";
  return london(d).toFormat("ccc d LLL yyyy, h:mm a");
}
export function fmtDate(d: Date) {
  return london(d).toFormat("cccc d LLLL yyyy");
}
export function fmtTime(d: Date) {
  return london(d).toFormat("h:mm a");
}
/** Format a start..end range, showing the end date only if it's another day. */
export function fmtRange(start: Date | null, end: Date | null) {
  if (!start) return "No time set";
  if (!end) return fmtDateTime(start);
  const s = london(start), e = london(end);
  if (s.hasSame(e, "day")) return `${s.toFormat("ccc d LLL yyyy, h:mm a")} – ${e.toFormat("h:mm a")}`;
  return `${s.toFormat("ccc d LLL, h:mm a")} – ${e.toFormat("ccc d LLL yyyy, h:mm a")}`;
}
