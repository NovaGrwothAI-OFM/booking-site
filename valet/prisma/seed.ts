import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

const DEFAULT_HOURS = {
  "1": { open: "08:00", close: "17:00" }, "2": { open: "08:00", close: "17:00" }, "3": { open: "08:00", close: "17:00" },
  "4": { open: "08:00", close: "17:00" }, "5": { open: "08:00", close: "17:00" }, "6": { open: "09:00", close: "14:00" }, "7": null,
};

// Starter services – edit everything from the dashboard (Services page).
const SERVICES = [
  { name: "Interior detailing", description: "Deep vacuum, steam clean, shampoo of seats and carpets, dashboard and trim dressed, glass cleaned.", pricePence: 9000, durationMins: 180, isWrap: false },
  { name: "Exterior detailing", description: "Snow foam pre-wash, two-bucket hand wash, decontamination, wheels and tyres, sealant protection.", pricePence: 7500, durationMins: 150, isWrap: false },
  { name: "Full valet", description: "Inside and out – our complete interior and exterior clean in one visit.", pricePence: 15000, durationMins: 300, isWrap: false },
  { name: "Full or partial vehicle wrap", description: "Colour change or accent wrap – roof, bonnet, mirrors, chrome delete and more. Quoted after we see your car.", pricePence: null, durationMins: 1440, isWrap: true },
  { name: "Paint correction and polishing", description: "Machine polishing to remove swirls, scratches and oxidation. Price depends on paint condition.", pricePence: null, durationMins: 480, isWrap: false },
  { name: "Ceramic coating", description: "Long-lasting gloss and protection. Includes prep and single-stage polish.", pricePence: null, durationMins: 480, isWrap: false },
];

async function main() {
  await prisma.settings.upsert({ where: { id: 1 }, update: {}, create: { id: 1, workingHours: DEFAULT_HOURS, businessName: process.env.BUSINESS_NAME || "Your Detailing Co." } });
  if ((await prisma.service.count()) === 0) {
    await prisma.service.createMany({ data: SERVICES.map((s, i) => ({ ...s, sortOrder: i + 1 })) });
    console.log("Added starter services");
  }
}
main().finally(() => prisma.$disconnect());
