<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Membership rules (plans, prices, dates, status, owner stats) are pure functions in `src/lib/gym.ts`, tested in `src/test/gym.test.ts`; components never recompute them. Why: one source of truth for money and validity.
- Member data is demo-only in browser localStorage via `src/lib/gym-store.ts` (`useMembers()` returns null until the browser has loaded); render data-dependent UI only after it is non-null. Why: the spec's "Demo mode" and to avoid SSR hydration mismatches.
- WhatsApp messages, the owner PIN and the member login (WhatsApp number + Member ID, `useMemberSession()` in `src/lib/gym-store.ts`) are demo simulations in the browser; nothing is sent and neither login is real access control. Why: no backend yet — replace them when one is added.
- `/member/$code` shows its content only to the member logged in with that code; everyone else gets the login form. `/login` is the member login page. Why: a member link alone must not open someone's pass.
- Pages: `/` join, `/admin` owner dashboard, `/member/$code` member pass; `/?m=CODE` and `/#admin` redirect to them. Why: keeps the spec's link shapes working.
- Colours come from the tokens in `src/styles.css` (header, brand amber, teal, success/warning/danger); no hard-coded colour utilities in components.
- Attendance is a list of ISO dates on each member (`attendance`, optional on older saved data — read it through `visits()`); check-in rules live in `src/lib/gym.ts`. Only the owner marks it, from `/admin`; the member page is read-only. Why: one visit per day, only an active plan may check in, and the user chose owner-only marking.
