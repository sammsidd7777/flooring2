
  # Luxury Interior Brand Design

  This is a code bundle for Luxury Interior Brand Design. The original project is available at https://www.figma.com/design/gks4XbL8shCDGztdCWacbq/Luxury-Interior-Brand-Design.

## Running the website and assistant

Install dependencies with `npm install`, then run `npm run dev`. The command starts the Vite frontend and the Node assistant API together. The API listens on port `8787` by default; set `ASSISTANT_API_PORT` to change it.

The assistant uses an OpenAI-compatible chat-completions provider from the Node server. Configure these server-side values in `.env` or the hosting environment:

- `AI_API_KEY`: secret provider key. Never prefix this value with `VITE_`.
- `AI_BASE_URL`: provider API base URL (defaults to `https://api.openai.com/v1`).
- `AI_MODEL`: provider model name (defaults to `gpt-4o-mini`).
- `ALLOWED_ORIGINS`: optional comma-separated allow-list for a separately hosted frontend.
- `PORT`: production Node server port.

The assistant sends the current conversation history and the published carpet catalogue to the provider. Conversation history stays in the current page session; this site does not save a chat transcript. The provider receives messages to generate replies, and its own retention is governed by that provider's terms. The server validates messages, limits request size and frequency, and keeps provider credentials out of browser code. If `AI_API_KEY` is absent or the provider cannot respond, the interface says so and offers direct human contact rather than returning scripted answers.

For production, run `npm run build` and then `npm start` on a Node host. This server serves the built website and `/api/assistant/*` on the same origin. If hosting the frontend separately, set the public `VITE_ASSISTANT_API_URL` to the backend base URL and configure `ALLOWED_ORIGINS` on the backend.

Run the assistant API contract tests with `npm run test:assistant`. They exercise 20 English, Hinglish, product, measurement, follow-up, and unknown-question inputs through a mocked provider. A live conversational test requires a valid provider key and is not simulated by these tests.

## Carpet assistant contact settings

The floating assistant uses the published Krishna Enterprises WhatsApp, phone, and email contacts by default. Override these public contact details with Vite environment values:

- `VITE_WHATSAPP_NUMBER`: WhatsApp number in international format using digits only (defaults to `919319106111`).
- `VITE_BUSINESS_PHONE`: phone number for direct calls (defaults to `+919625852201`).
- `VITE_BUSINESS_EMAIL`: email for direct enquiries (defaults to `jhakrishna2711@gmail.com`).

Add these public values to `.env` and restart the development server. Callback details are not delivered or saved because no callback backend is configured.

## Admin CMS, Supabase, Cloudinary, and SEO

The admin CMS is hosted at `/admin`. Public website pages continue to work without cloud configuration using the existing catalogue content. Admin sign-in and cloud-backed editing require Supabase. Missing configuration is shown as a setup error; it is not replaced with localStorage or fake data.

### Environment values

Copy `.env.example` to `.env` for local work:

- `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`: Supabase project URL and public publishable key used by the browser and production Node server. This key is not a secret/service-role credential; keep the migration's RLS policies enabled.
- `VITE_CLOUDINARY_CLOUD_NAME` and `VITE_CLOUDINARY_UPLOAD_PRESET`: public Cloudinary cloud name and a restricted **unsigned** upload preset.
- `AI_API_KEY`, `AI_BASE_URL`, and `AI_MODEL`: existing assistant server settings. Keep `AI_API_KEY` server-side.

Never use a `VITE_` prefix for Supabase service-role keys, Cloudinary API secrets, or image-enhancement provider keys.

### Supabase setup and first admin

1. Create a Supabase project and configure the public values above. The frontend and Node SEO server use this same URL/key pair; do not create duplicate `SUPABASE_URL` or `SUPABASE_ANON_KEY` variables for them.
2. Install/use the Supabase CLI, link this repository to the project, and apply the checked-in migration with `supabase db push` (or run `supabase/migrations/20261208000000_cms_and_seo.sql` in the SQL Editor). It creates the CMS, media, SEO, redirect, and keyword tables, enables RLS, and seeds the requested categories.
3. In Supabase Auth, enable the sign-in method you intend to use. For a private CMS, disable public sign-ups and invite/create the initial account from the Supabase dashboard.
4. Approve only that account by running this in the SQL Editor, replacing the email:

   ```sql
   insert into public.admin_users (user_id, email)
   select id, email
   from auth.users
   where lower(email) = lower('admin@example.com')
   on conflict (user_id) do nothing;
   ```

5. Visit `/admin/login` and sign in with that invited account. Add future approved admins through a trusted Supabase dashboard/SQL workflow. The browser cannot grant admin access, and no password is stored by this application.

The public website reads only visible categories, published products, enabled banners, and public SEO fields under RLS. Admin edits require a signed-in user whose `auth.users.id` exists in `admin_users`.

Supabase Edge Functions use the platform-provided `SUPABASE_URL` and `SUPABASE_ANON_KEY` environment values inside their server runtime to validate the caller and query the RLS-protected admin approval table. These are automatically supplied by Supabase and are not frontend variables; do not copy them into the Vite environment or add another manually maintained copy.

### Cloudinary setup

Create a Cloudinary upload preset configured as **unsigned** and restrict it to the site's upload use: JPEG/PNG/WebP/AVIF formats, a 15 MB maximum file size, an appropriate folder, and no overwrite. Set its cloud name and preset in the two `VITE_CLOUDINARY_*` variables. The browser shows upload progress and stores the returned secure URL, public ID, dimensions, format, and byte size in Supabase.

Permanent Cloudinary deletion is privileged and uses the `cloudinary-delete` Supabase Edge Function. Deploy it and set its server-side secrets through the Supabase CLI:

```sh
supabase functions deploy cloudinary-delete
supabase secrets set CLOUDINARY_CLOUD_NAME=... CLOUDINARY_API_KEY=... CLOUDINARY_API_SECRET=...
```

Do not put the Cloudinary API key or secret in a frontend environment variable. Deleting a media item first checks that it is not assigned to a product, category, or banner and asks for confirmation.

Deploy the other protected Supabase functions when enabling their features:

```sh
supabase functions deploy image-enhancer
supabase functions deploy image-alt-suggestion
supabase secrets set ALLOWED_ORIGINS=https://your-domain.example AI_API_KEY=... AI_BASE_URL=https://api.openai.com/v1 AI_MODEL=gpt-4o-mini
```

For enhancement, also set `IMAGE_ENHANCER_ENDPOINT`, `IMAGE_ENHANCER_API_KEY`, and `IMAGE_ENHANCER_OUTPUT_HOSTS`. `image-enhancer` additionally uses the server-side `CLOUDINARY_CLOUD_NAME`. The alt-text suggestion function uses `AI_API_KEY` and the optional `AI_BASE_URL`/`AI_MODEL`; configure a model that supports image inputs. These are Supabase function secrets, not Vite variables.

### AI image enhancement

The image-enhancer page is a real provider integration point, not a local image filter or simulated result. The endpoint must accept the request contract implemented by that function and return an `enhancedImageUrl` from an allowed HTTPS host. With no provider configured, the page reports that enhancement is unavailable and does not claim a result.

The Media Library's optional alt-text suggestion button sends the selected Cloudinary image to a server-side OpenAI-compatible vision model. Deploy `supabase/functions/image-alt-suggestion` and configure `AI_API_KEY` (plus optional `AI_BASE_URL` and `AI_MODEL`) as Supabase function secrets. The key stays server-side; the provider must support image input. Suggestions are editable and must be reviewed before saving. Without the function or provider, the UI surfaces the setup/provider error and manual alt-text editing remains available.

### SEO, Google integrations, and production hosting

SEO fields are saved in Supabase. Page, product, and category controls feed public metadata, canonical/robots directives, Open Graph/Twitter tags, breadcrumbs, and truthful Organization/LocalBusiness/Product JSON-LD. Products are marked up only with information actually present; no rating, price, review, or stock claims are fabricated. Search Console verification, GA4 and GTM IDs are optional. Enter real IDs under Admin → Settings; tag scripts are emitted only for correctly formatted IDs, and this CMS does not invent analytics reports or rankings.

Use the Node server for production (`npm run build`, then `npm start`) to serve server-rendered head metadata, HTTP 404 responses, configured redirects, `/robots.txt`, and a sitemap built from published/visible Supabase content. A plain static Vite host does **not** run these dynamic server features; configure equivalent host/serverless handlers or prerendering before relying on its sitemap/404 behavior. Add the deployed HTTPS origin to SEO settings as the canonical domain. Submit `https://your-domain/sitemap.xml` in Google Search Console after deployment.

The React app also updates metadata after navigation, but that client-side behavior alone is not a substitute for server rendering or prerendering for crawlers. Admin routes are noindex and the Node server also sends an `X-Robots-Tag` header for them.

### Implemented versus configuration-dependent

- Implemented in the repository: protected admin routing and approved-admin checks, CMS screens and CRUD, category seeds, RLS migration, unsigned upload client, media metadata management, public product/category/banner integration, SEO settings and page/product/category controls, redirects, sitemap/robots/404 server handling, Google ID injection, and explicit unavailable states for unconfigured services.
- Requires project setup/deployment: Supabase project/auth and migration, approved admin row, Cloudinary account and restricted preset, Cloudinary-delete Edge Function and secrets, Node-compatible production hosting (or equivalent serverless replacements), and optional real Google IDs.
- Not active until a provider is selected/configured: AI image enhancement and automated visual-content alt-text suggestions. No real Cloudinary or Supabase upload/CRUD test can be performed until project credentials are configured.
  