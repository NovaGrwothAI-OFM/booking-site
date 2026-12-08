import SiteHeader from "@/components/SiteHeader";
import { prisma } from "@/lib/db";
import BookingForm from "./BookingForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Book Your Car In" };

export default async function BookPage() {
  const services = await prisma.service.findMany({
    where: { active: true },
    orderBy: { sortOrder: "asc" },
    select: { id: true, name: true, description: true, pricePence: true, durationMins: true, isWrap: true },
  });
  return (
    <>
      <SiteHeader showBook={false} />
      <BookingForm services={services} />
    </>
  );
}
