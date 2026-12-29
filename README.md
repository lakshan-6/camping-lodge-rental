# Camping Lodge
Next.js App Router + TypeScript + Tailwind + Framer Motion + Supabase. This is an implementation starter with a read-only demo catalogue when no Supabase URL is configured. It is not independently production-tested.

## Development checks

Use Node 22.18+ or Node 24 for the TypeScript tests. Run `npm run check` for type checking and offline form and rental tests. Run `npm run build` separately to verify the production bundle. Avoid running a build alongside the development server in the same directory because both use `.next`.

Rental date validation and saved selections live in `lib/rental-dates.ts`. The admin package editor uses `components/PackagePricingFields.tsx` and shares `lib/package-items.ts` with the save handler. Update `tests/rental.test.mjs` when changing these rules. Public form protections live in `lib/public-form-guard.ts` and have tests in `tests/public-forms.test.mjs`.

## Local setup (Windows PowerShell)
1. Install Node.js 22.18+ or 24 and open the project folder.
2. Run `npm ci`. Only run `Copy-Item .env.example .env.local` if `.env.local` does not already exist.
3. Run `npm run dev`, browse http://localhost:3000. Demo data is visible without credentials; real submissions require Supabase.
4. Create a Supabase project. In SQL Editor run `supabase/schema.sql` once, then `supabase/seed.sql` once on the empty schema. These scripts are not migrations for an existing database.
5. Copy Project URL, anon (legacy) key and service role key into `.env.local`. Never share or commit the service role key. Restart Next.js.
6. In Supabase Authentication create a user (or register through the website and verify email). Copy its UUID. In SQL Editor run:

```sql
insert into public.roles(user_id, role) values ('REPLACE-WITH-AUTH-USER-UUID','Owner');
```

7. Sign in at `/account` and open `/admin`. Staff accounts must first exist in Supabase Auth; the Owner can assign their UUID in Users.
8. In Supabase Authentication > URL Configuration, set Site URL to the production HTTPS origin and add the exact account URLs to Redirect URLs, for example `http://localhost:3000/account` and `https://YOUR-DOMAIN/account`.

## Google sign-in

1. Create a Google OAuth **Web application** client. Use the Supabase Google provider's callback URL as the Google client's authorized redirect URI, typically `https://PROJECT-ID.supabase.co/auth/v1/callback`.
2. Enable Google in Supabase Authentication > Providers and enter the Google client ID and secret there. Keep the secret in the provider settings.
3. Check that the Google consent screen permits your intended users. If the app is in testing, add the Google accounts you will test with. Publish the app for general customer access.
4. Verify that the deployment has `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. After enabling the provider in Supabase, set `NEXT_PUBLIC_GOOGLE_SIGN_IN_ENABLED=true` in Vercel and redeploy. Test from `/account` in a private browser window. The flow should return to the same site's `/account` with the customer signed in.

See [Supabase Google sign-in setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).

## Email
Enable two-step verification on the Gmail sender account and create an app password (if eligible). Set SMTP_USER and SMTP_PASSWORD; set host smtp.gmail.com, port 465. Contact messages are stored before email is attempted; the UI explicitly reports if notification failed. The recipient is read from site settings. Test with a real message.

## Google Places and map
Only /reviews requests the EmbedSocial Classic Google Reviews Feed. If its frame stays empty, visitors see the same five-review fallback as the homepage. Both pages load the free ReviewRover grid in an isolated frame using the Google Place ID. The free widget shows up to five reviews. Read and write links remain available if the widget fails. No Google Cloud key, billing or quota migration is needed.

## Analytics (Google Analytics 4)
Analytics is off until `NEXT_PUBLIC_GA_MEASUREMENT_ID` is set. It is read at build time, so add it to the hosting build environment and rebuild.
1. Create a GA4 property and a Web data stream for `https://www.campinglodgelk.com`. Copy the Measurement ID (`G-…`).
2. In the data stream, open **Redact data** and add `text` to the query parameters to redact. WhatsApp links carry the customer's prefilled message in `?text=`, and GA4's automatic outbound-click tracking would otherwise record it.
3. Mark `generate_lead` as a key event. The site also sends `add_to_cart`, `begin_checkout` and `whatsapp_click` (with the page it came from).
4. The privacy policy mentions Google Analytics automatically when the ID is set. Visitors from the EU or UK may need a cookie consent banner before analytics loads; check what applies to the business.

## Session recordings (Microsoft Clarity)
Clarity records heatmaps and session replays. It is off until `NEXT_PUBLIC_CLARITY_PROJECT_ID` is set, and like the GA ID it is read at build time.
1. Create a project at https://clarity.microsoft.com for `https://www.campinglodgelk.com`. Copy the project ID: it is in the project settings, and it is the code after `/tag/` in Clarity's install snippet.
2. Set the ID in the hosting build environment and rebuild.
3. Recordings cover guests only. Clarity never loads on `/admin`, `/account` or `/login`, for a signed-in visitor, or when a sign-in token or code is in the URL.
4. The checkout details and review, the contact form and the notify-me form are masked with `data-clarity-mask`. Mark any new form that collects customer details the same way.
5. Recordings can be filtered by the same events GA receives (`add_to_cart`, `begin_checkout`, `generate_lead`, `whatsapp_click`). Clarity's settings can also link the project to the GA4 property.
6. The privacy policy includes the disclosure Clarity's terms require when the ID is set. Microsoft requires a consent signal for visitors from the EEA, UK and Switzerland; check Clarity's consent settings and whether the business needs a cookie consent banner.

## Booking behavior
The browser validates rental dates, calculates an estimate from catalogue prices, delivery and deposit settings, and prepares a WhatsApp draft. The customer must send the draft. Staff handle stock, confirmation and booking records in a separate system. The site has no checkout or equipment availability API. Existing orders remain available to their customers as history. Keep the legacy tables for historical records.

## Deploy to Vercel
Push the extracted folder to a private Git repository, import it in Vercel as Next.js, set all environment variables, and set NEXT_PUBLIC_SITE_URL to your final HTTPS domain. Run `npm run typecheck` and `npm run build` locally before deploying. Update Supabase Auth redirect URLs. Configure production email and reviews. Verify guest and customer checkout, WhatsApp drafts, rental estimates, admin authorization, email failure handling, mobile rendering, storage uploads, and sitemap before launch.

## Known limitations / launch checklist
- Original logo was not attached; the included SVG and illustrated hero are placeholders. Upload actual gear photos and approved brand assets. Sample prices, stock and terms must be reviewed.
- Dependency installation and full build could not be verified in the creation environment. No live Supabase, Gmail, Google or Vercel credentials were provided. Do not use this for real customers until integration and security tests pass.
- Public page content is rendered client-side; metadata/sitemap exist but richer server-rendered SEO is a follow-up. Admin page routing is a shared catch-all screen; APIs enforce roles. Admin forms are basic, not a full rich text editor. Buy live mode is an enquiry catalogue, not a payment shop. Popularity uses featured ordering. No bilingual mode, independent gallery manager, email retry queue or distributed rate limiter. Add rate limiting/CAPTCHA and idempotency before public launch. No independent automated test suite.

## Expedition UI update
The original application now uses a dark premium visual system, CSS 3D liquid sculpture, pointer-responsive Framer Motion perspective, responsive cards and accessible line-art placeholders. No extra dependencies or SQL changes are required. Product images remain editable in admin; placeholders are not actual product photos. Replace the hero in Settings to use your own photography. The sculpture is CSS 3D, not a WebGL model. For a user who prefers reduced motion the CSS loops are disabled. The original logo remains a temporary asset until the real logo is supplied.

## Expedition 3D update
Run `npm install` again to install Three.js and its TypeScript types. The homepage uses a procedural WebGL tent model (drag to orbit, or use the rotation buttons). The contact page uses an illustrative landscape, not a photograph of the actual business. Configure the exact Google Maps embed under Settings; the directions button uses the saved map URL. About, Privacy and Refund pages are available at `/about`, `/privacy`, `/refund`; the policy text is a draft requiring business/legal review before publication. The admin panel manages catalogue content and customer enquiries.

### Realistic tent refinement
The homepage uses a procedural curved dome with woven fabric, seams, open entrance, lantern and rocky terrain. The supplied badge is cropped from the original uploaded image, used as the default logo and on the tent. Existing settings pointing to `/logo.svg` automatically use the new badge; if you previously uploaded a custom logo, select the new `public/logo.png` via Admin Settings. No database migration or new dependencies are required. This is a real-time stylized model, not a scanned photorealistic model.

## External PBR tent
See `public/models/README.md`. This release replaces procedural geometry with a GLB viewer. The third-party GLB itself is not included; the reference poster is the fallback.

## Cinematic photo slideshow edition
The homepage now uses three locally stored AI-generated camping concept images in `public/hero/` with automatic transitions, manual controls and reduced-motion support. The Settings hero image, if configured, is included as the first slide. No 3D model or Three.js dependency is required. These are promotional concept visuals, not photographs of the actual rental inventory or premises. Replace images with your own licensed photos if desired. Existing database and environment setup are unchanged.

## Website maintenance

- The admin UI is loaded on demand from `components/AdminPanel.tsx`. Public pages share the fields in `components/Field.tsx`.
- After editing source photos under `public/treks`, run `npm run images:treks` and commit the generated covers and `lib/trail-covers.json`. Full-size images are kept for galleries.
- GA4 and Clarity start only after the visitor opts in. Configure both public IDs at build time. Test both cookie choices and the footer preference control. Check GA4 for `whatsapp_draft_open` instead of `generate_lead` for new rental requests. This event counts draft attempts only.
