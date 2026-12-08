# Setup guide – get your booking site live

About 30 minutes. You need three free accounts: **Supabase** (database + photo storage), **Vercel** (hosting) and **Resend** (email) — or your own email's SMTP instead of Resend.

---

## 1. Create the database and photo storage (Supabase)

1. Sign up at **supabase.com** → **New project**. Pick region **London (eu-west-2)**. Save the database password.
2. Go to **Project Settings → Database → Connection string → ORMs/URI**. Copy:
   - the **Transaction pooler** string (port **6543**) → this is `DATABASE_URL`. Add `?pgbouncer=true` to the end.
   - the **Session pooler** string (port **5432**) → this is `DIRECT_URL`.
   Replace `[YOUR-PASSWORD]` in both with your database password.
3. Go to **Project Settings → API**. Copy the **Project URL** (`SUPABASE_URL`) and the **service_role** secret key (`SUPABASE_SERVICE_ROLE_KEY`).

You don't need to create the photo bucket — the site creates a private `car-photos` bucket the first time someone uploads. Photos are never public; they're only viewable through time-limited links.

## 2. Connect your business email

This is where **[YOUR BUSINESS EMAIL]** goes. Set `BUSINESS_EMAIL` to the address you want booking notifications sent to. Every notification has **Reply-To set to the customer**, so you just hit reply.

Then choose how the site *sends* email:

### Option A – Resend (recommended, best delivery)
1. Sign up at **resend.com** → **Domains → Add domain** → enter your domain (e.g. `yourdetailing.co.uk`).
2. Add the DNS records Resend shows you at your domain provider (GoDaddy, 123-reg, IONOS, Cloudflare…). Wait until it shows **Verified**.
3. **API Keys → Create API key** → copy it to `RESEND_API_KEY`.
4. Set `EMAIL_PROVIDER=resend` and `EMAIL_FROM="Your Business <bookings@yourdetailing.co.uk>"` (must be on the verified domain).

### Option B – your existing mailbox (Gmail, Outlook, Zoho…)
1. **Gmail / Google Workspace:** turn on 2-Step Verification, then create an **App password** at myaccount.google.com/apppasswords.
   Use `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER=you@gmail.com`, `SMTP_PASS=<the 16-letter app password>`.
2. **iCloud Mail:** create an app-specific password at account.apple.com (Sign-In and Security → App-Specific Passwords).
   Use `SMTP_HOST=smtp.mail.me.com`, `SMTP_PORT=587`, `SMTP_USER=you@icloud.com`, `SMTP_PASS=<the app-specific password>`.
3. **Outlook / Microsoft 365:** `SMTP_HOST=smtp.office365.com`, `SMTP_PORT=587` (SMTP AUTH must be enabled for the mailbox).
4. Set `EMAIL_PROVIDER=smtp` and `EMAIL_FROM` to the **same address** as `SMTP_USER`.

No domain? Option B with Gmail or iCloud is the quickest. Both allow a few hundred emails a day, which is plenty.

## 3. Put the site online (Vercel)

1. Unzip the project. Create a free account at **vercel.com**.
2. Easiest route: install the Vercel CLI (`npm i -g vercel`), open a terminal in the unzipped folder and run `vercel`. (Or upload the folder to a GitHub repo and **Import** it in Vercel.)
3. In Vercel → your project → **Settings → Environment Variables**, add every variable from `.env.example` with your real values:
   - `ADMIN_PASSWORD` – the password for your dashboard. Make it long.
   - `SESSION_SECRET` – any random 32+ characters (mash the keyboard, or use a password generator).
   - `SITE_URL` – your site's address, e.g. `https://yourdetailing.vercel.app` (update it if you add your own domain).
   - `BUSINESS_NAME`, `BUSINESS_EMAIL`, `BUSINESS_PHONE`.
   - The Supabase and email values from steps 1 and 2.
4. **Redeploy** (Deployments → ⋯ → Redeploy). The first build sets up the database tables and adds the six starter services.
5. Optional: **Settings → Domains** to use your own domain (e.g. `book.yourdetailing.co.uk`). Then update `SITE_URL` and redeploy.

## 4. Set your availability, services and prices

Go to **`<your site>/admin`** and log in with `ADMIN_PASSWORD`.

1. **Availability**
   - Tick the days you work and set opening/closing times (UK time). Untick days you're always closed.
   - **Start times every** – how often customers can start a job (30 minutes is a good default).
   - **Minimum notice** – e.g. 24 hours stops same-day surprises.
   - **How far ahead** – e.g. 90 days.
   - **Gap between jobs** – travel/clean-up time between bookings.
   - **Block out time** – holidays, days off or appointments. Tick "Whole day(s)" for full days.
2. **Services** – edit the names, descriptions, prices and durations.
   - **Fixed price** = the customer books and it's confirmed instantly.
   - **Request a quote** = the customer chooses a *preferred* time that stays pending until you send a quote or confirm it.
   - **Duration** is the hours of work. Longer than one day (e.g. a full wrap) automatically carries over to your next working day(s), so customers only see start times where the whole job fits.
   - Tick **"Ask for wrap colour, finish & parts"** on any wrap service.

## 5. Test it, then share the link

1. Open **`<your site>/book`** on your phone and make a test booking with your own email. Add a photo.
2. Check that you get the **owner notification** (with the photo link) and the **customer confirmation**. Check spam the first time.
3. In the dashboard, open the test booking and **Cancel** it so the slot frees up.
4. Share **`<your site>/book`** – that link goes straight to the booking form. Put it in your Instagram/Facebook bio, Google Business profile and WhatsApp.

---

## Day-to-day

- **Dashboard** – today's and upcoming jobs, plus enquiries waiting on you.
- **Enquiries** – quote requests. Open one to see the photos, then either:
  - **Send a quote**: enter a price, time and message. The customer gets an "Accept quote & book" button. When they accept, it goes into your diary and you get an email.
  - **Confirm booking now**: if you've already agreed the price, for example over the phone.
  - **Decline**.
- **Bookings** – search by name, email, reg or reference. Open one to **reschedule**, **cancel** or **mark completed**, and to add private notes.
- Double bookings can't happen. Every booking is re-checked at the moment it's saved, and your blocked time is always respected.

## Running it on your own computer (optional)

Needs Node.js 20+ and a Postgres database.
```
cp .env.example .env     # set STORAGE_DRIVER=local and EMAIL_PROVIDER=console to test without accounts
npm install
npx prisma migrate deploy && npm run db:seed
npm run dev              # http://localhost:3000
```
