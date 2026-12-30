# SX3C Innoventure 2.0 Registration Portal

A static GitHub Pages frontend with Supabase database, private receipt storage, and an invitation-only admin dashboard.

## Included
- Responsive futuristic registration page.
- Team size selector (1–3) with dynamic member fields.
- Member name, academic level, section A–I, and college email for every member.
- One theme selection.
- Payment receipt image upload (max 5 MB).
- Two independent Yes/No consent questions per member.
- Admin login, registration search, receipt viewing, CSV export.
- Super Admin-only invitation of additional administrators.

## 1. Create Supabase project
Create a project at https://supabase.com/dashboard.

In Project Settings > API, copy:
- Project URL
- Publishable key (or legacy anon public key)

Do not use the `service_role` key in frontend code.

## 2. Set up the database
Open Supabase SQL Editor and run all contents of `supabase-schema.sql`.

The SQL creates:
- `registrations`
- `admin_users`
- private `payment-receipts` storage bucket
- Row Level Security policies

## 3. Configure the frontend
Edit `script.js` and `admin.js`:
```js
const SUPABASE_URL = "https://YOUR_PROJECT_REF.supabase.co";
const SUPABASE_ANON_KEY = "YOUR_PUBLIC_PUBLISHABLE_OR_ANON_KEY";
```
Use exactly the same project URL and public key in both files.

## 4. Add the payment QR
Open `index.html` and find:
```html
<div class="qr-placeholder">
...
</div>
```
Replace that whole block with:
```html
<div class="qr-display">
  <img src="assets/payment-qr.png" alt="SX3C Innoventure 2.0 payment QR code">
  <p>Scan to pay NPR 150 per team.</p>
</div>
```
Create an `assets` folder and put your official QR image there as `payment-qr.png`.
Add CSS:
```css
.qr-display { text-align:center; margin:18px 0; padding:18px; background:#fff; border-radius:13px; color:#13243a; }
.qr-display img { display:block; width:min(220px,100%); height:auto; margin:auto; }
.qr-display p { font-size:12px; font-weight:700; }
```
The QR is embedded in the page; visitors scan it directly and do not need to download it.

## 5. Create the first Super Admin
1. In Supabase > Authentication > Users, create/invite your own admin account.
2. Copy the Auth user's UUID.
3. In SQL Editor run (replace the placeholder):
```sql
insert into public.admin_users(user_id, role)
values ('YOUR-AUTH-USER-UUID', 'super_admin');
```
4. Sign in at `/admin.html`.

## 6. Deploy the invitation Edge Function
The admin dashboard's invite feature calls `invite-admin`. Deploy it using Supabase CLI from the project folder (or deploy the function folder through your preferred Supabase workflow).

Set function secrets:
```bash
supabase secrets set SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
```
Deploy:
```bash
supabase functions deploy invite-admin
```
The service-role key is used only by this server-side Edge Function. Never commit it to GitHub.

## 7. Deploy with GitHub Pages
1. Create a GitHub repository, for example `sx3c-innoventure-registration`.
2. Upload `index.html`, `style.css`, `script.js`, `admin.html`, `admin.css`, and `admin.js` to the repository root.
3. Upload `supabase-schema.sql` and `README.md` too (they are not required for the public page but useful for maintenance).
4. Add the `supabase/functions/invite-admin/index.ts` function in the matching folder if you will deploy from this repository.
5. In repository Settings > Pages, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
6. Your site will be available at `https://YOUR-GITHUB-USERNAME.github.io/YOUR-REPOSITORY/`.
7. Admin page: `https://YOUR-GITHUB-USERNAME.github.io/YOUR-REPOSITORY/admin.html`.

## 8. Security and operational notes
- The browser uses only the Supabase publishable/anon key. This key is intended to be public; RLS must remain enabled.
- Never expose the service-role key in HTML, CSS, JavaScript, GitHub, screenshots, or public messages.
- The receipt bucket is private. Only active admins can create signed download links.
- Admin access is controlled by `admin_users.active`. To revoke an admin, run:
```sql
update public.admin_users set active=false where user_id='ADMIN-AUTH-USER-UUID';
```
- To promote another admin to Super Admin, run a controlled SQL update as the project owner:
```sql
update public.admin_users set role='super_admin' where user_id='ADMIN-AUTH-USER-UUID';
```
- Admin invitation currently uses Supabase's built-in invitation email. It does not send registration confirmation emails.
- The receipt file is uploaded before the registration row is inserted. If the row insert fails, the frontend attempts to delete the uploaded file.
- Configure Supabase Auth email templates and allowed redirect URLs before inviting admins.
- For a production public form, consider adding CAPTCHA / rate limiting and server-side validation for member fields and consent values. The current RLS policy protects data access, but a public form can still receive spam submissions.
- Test with dummy registrations and test receipts before publishing the official payment QR.
