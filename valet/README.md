# Car detailing & wrapping booking site

Next.js 15 + Postgres (Prisma) + Supabase Storage + Resend/SMTP email. All times Europe/London.

- `/` – landing page with "Book Your Car In"
- `/book` – the 5-step booking form (share this link)
- `/booking/<token>` – customer's booking / quote page (accept quote)
- `/photos/<token>` – secure photo gallery linked from your notification email
- `/admin` – your dashboard (password login)

See **SETUP-GUIDE.md** to go live.

Code map: `src/lib/availability.ts` (slots, multi-day jobs, double-booking lock), `src/lib/emails.ts` (all email templates), `src/data/vehicles.ts` (UK make/model/year list – add models there), `src/app/admin/actions.ts` (dashboard actions), `prisma/schema.prisma` (database).
