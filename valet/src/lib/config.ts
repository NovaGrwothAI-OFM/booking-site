export const TZ = "Europe/London";

export const config = {
  siteUrl: (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  businessName: process.env.BUSINESS_NAME || "Your Detailing Co.",
  businessEmail: process.env.BUSINESS_EMAIL || "",
  businessPhone: process.env.BUSINESS_PHONE || "",
  emailFrom: process.env.EMAIL_FROM || "",
};

export function formatPrice(pence: number | null | undefined) {
  if (pence == null) return "Request a quote";
  const pounds = pence / 100;
  return "£" + (Number.isInteger(pounds) ? pounds.toString() : pounds.toFixed(2));
}

export function formatDuration(mins: number) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h && m) return `${h} hr ${m} min`;
  if (h) return `${h} hr${h > 1 ? "s" : ""}`;
  return `${m} min`;
}

export type ServiceSnapshot = {
  id: string;
  name: string;
  pricePence: number | null;
  durationMins: number;
  isWrap: boolean;
};
