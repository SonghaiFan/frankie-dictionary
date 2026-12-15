# Frankie Dictionary community backend

This folder holds the Supabase schema, row-level security and local configuration for community submissions. The built-in words in `public/data/data.js` are not stored here and are unaffected: without Supabase settings the app runs as the built-in dictionary and hides every community feature.

## What the database enforces

| Who | Can |
|---|---|
| Visitor (anon) | Read published community entries and public display names. |
| Signed-in user | Save private drafts (`draft`) or submit entries (`pending_review`) as themselves; read, edit, publish, withdraw or delete their own entries; sync liked terms in `user_likes`; change their own display name. |
| Administrator | Everything above, plus read the review queue (also accessible at `/manage`) and call `review_entry` to approve, return with an optional note, or take down a published entry. |

### Schema upgrades

- `migrations/20261215000000_add_draft_enum_value.sql` and `migrations/20261215000001_add_drafts_likes_and_source.sql` add `draft` status, `source` (`manual` / `ai`), optional rejection reason in `review_entry`, and the `user_likes` table for the standalone `public` schema.
- `frankie_one_dictionary_upgrade.sql` contains the matching two-step upgrade for the Frankie One `dictionary` schema.
- Until the upgrade is applied, the app degrades gracefully (private drafts and likes stay in `localStorage`, publishing still submits directly to `pending_review`, and blank rejection notes fall back to a default note).

- Users cannot publish their own entries, write review fields, change owners, or make themselves administrators. Table privileges are revoked first and re-granted per column, so Supabase's default "grant all to anon/authenticated" does not open those columns.
- Editing a published entry sends it back to review and hides it until approved again.
- One open submission per user per word, at most 20 open submissions per user, and the same interpretation of a word can be published only once.
- Deleting an account cascades to the profile and its entries.

## Local workflow

Requires Docker and the Supabase CLI. Ports are shifted to `544xx` so this stack can run beside other local Supabase projects.

```bash
supabase start          # applies supabase/migrations
cp .env.example .env.local
# NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54421
# NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<Publishable key printed by supabase start>
npm run dev
```

Confirmation and password-reset emails are captured by Mailpit at `http://127.0.0.1:54424`.

## Hosted setup

Production uses the free Supabase project `frankie-dictionary` (ref `woounidenwfvojcokiar`, Tokyo) in SonghaiFan's Org, separate from Frankie Cards. Its Site URL is `https://blue-dictionary.vercel.app`, email confirmation is on, and Vercel Production and Preview hold the two `NEXT_PUBLIC_SUPABASE_*` variables. Emails use Supabase's default sender: custom templates and subjects require custom SMTP on the free plan, and the default sender is rate-limited.

To set up another project:

1. Create or choose a Supabase project, then `supabase link --project-ref <ref>` and `supabase db push`.
2. Push Auth settings with `supabase config push`, or set them in the dashboard: Site URL `https://blue-dictionary.vercel.app`, redirect URLs as in `config.toml`, email confirmations on. Configure custom SMTP before real use.
3. In Vercel, set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and redeploy. Never put a secret or service-role key in a `NEXT_PUBLIC_` variable.
4. Promote the first reviewer from the SQL editor:

```sql
update public.profiles as profile
set is_admin = true
from auth.users as auth_user
where profile.id = auth_user.id
  and auth_user.email = 'reviewer@example.com';
```

Use `is_admin = false` to remove review access.
