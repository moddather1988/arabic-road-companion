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
- The whole launcher renders client-only inside `LauncherShell` (mounted from `__root.tsx`) on a fixed-height 720-unit stage that scales to the screen; keeps layout identical across head-unit resolutions.
- Cockpit state lives in zustand stores under `src/lib/cockpit/` (settings persisted to localStorage, drive/music/location in memory); pure rule helpers there are covered by `src/test/cockpit-rules.test.ts`.
- The road scene is a single canvas (`RoadScene`) reading speed from the drive store per frame, so React never re-renders at 60fps.
- All UI strings go through `useT()` in `src/lib/cockpit/i18n.ts` (Arabic default, English secondary).
- Installable app: hand-written `public/manifest.webmanifest` + `vite-plugin-pwa` (generateSW, output into `dist/client`, NetworkFirst for pages, no navigateFallback); the service worker registers only via `src/lib/pwa/register-sw.ts`, guarded by `sw-guard.ts` (never dev/preview/iframe, `?sw=off` kill switch) so previews never serve stale code.
- Audio: one shared HTMLAudioElement inside `music-store.ts` drives both device songs (session object URLs) and live radio (`radio-stations.ts`), with Media Session handlers so steering-wheel/system media keys work.
- Rear-camera video uses browser-exposed cameras only, starts on explicit user action, and stops all tracks on exit; never imply access to the vehicle reverse-camera system.
- Weather screens share the dashboard weather query and location store so readings and fallback location remain consistent.
