# Desktop timer: parked

The first version of Stint ships **web only**. A desktop timer for Mac and Windows was built in the
prototype, worked (desktop 0.2.3, Nov 2026) and was removed on 2026-12-01 to focus on the web app.
This page is what's needed to bring it back, rebuilt properly on the real product.

## Where the code is

- **Git tag `desktop-parked`:** the last commit with everything in place. `git checkout desktop-parked`
  to run it, or `git show desktop-parked:<path>` to read one file.
- What it was made of (paths at that tag):
  - `prototype/desktop/`: the Tauri 2 shell (Rust): frameless always-on-top window, menu bar / tray
    icon, deep links, autostart, updater. Its `README.md` has the run / release / build steps.
  - `prototype/widget/`: the widget page (`/?widget`), loaded by the shell from the live website, so
    most UI changes shipped with a Vercel deploy and no desktop release.
  - `prototype/lib/desktopLink.ts` + `supabase/functions/desktop-link`: one-click sign-in from the web.
  - `prototype/lib/presence.ts` + `prototype/components/DesktopNotice.tsx`: "is the desktop app running?"
  - `.github/workflows/desktop-release.yml`: builds Mac (universal) + Windows and publishes a GitHub Release.
- Release tags `desktop-v0.2.0` … `desktop-v0.2.3` and their GitHub Releases are still there.

## Keep these safe (hard to get back)

- **Updater signing key:** `~/.tauri/stint-updater.key` (+ `.pub`), also the repo secret
  `TAURI_SIGNING_PRIVATE_KEY`. Without it, apps already installed can never update themselves again.
  Keep a copy in a password manager.
- **App ID `app.stint.desktop`:** reuse it. Changing it makes macOS / Windows treat it as a different app.

## How it worked (the parts worth reusing)

- **Sync through the database, nothing else.** The widget was just another signed-in client: it read
  and wrote the same `active_sessions` / items rows over Supabase realtime, so web and desktop followed
  each other with no special protocol. Keep it that way.
- **Presence.** Every client tracks itself on the `sync-<userId>` realtime channel (`{ app: 'web' }`
  now, `'desktop'` for the widget). The web app used it to show "Desktop app required" and the
  Settings status. The web app still announces itself, so a future desktop app can see it.
- **One-click sign-in.** Desktop "Sign in" opens the web app at `/?connect=<state>`. The signed-in web
  app asks `desktop-link` (service role, checks the caller's JWT) for a magic-link `token_hash` and
  opens `stint://auth?state=…&token_hash=…`. The app checks `state` is the one it started, then
  `verifyOtp`s its own session. A new link voids the previous one, so fetch once, open many.
- **Opens by itself.** Starting a session on the web opened `stint://open`, but only if this browser
  had seen the app (localStorage flag), since unknown `stint://` links show errors in some browsers.
- **Auto-update.** Checked at launch + every 3 h, installed and restarted only while no session ran.

## Lessons

- **Unsigned apps hurt.** Mac: "can't be opened" → System Settings → Privacy & Security → Open Anyway
  (sometimes "damaged": `xattr -cr /Applications/Stint.app`). Windows: SmartScreen → More info → Run
  anyway. Budget code signing before a real launch: Apple Developer ($99/yr) + notarization, and a
  Windows certificate (or the Microsoft Store).
- **Always on top on Mac** needed care: time's up had to force the window to the front even with the
  setting off, and the window must not minimize into the Dock (hide it instead).
- **Tauri's `Notification` stand-in has no `close()`**: call `close?.()` if notifications are shared code.
- **Loading the widget from the website** made iteration fast, but it ties installed apps to a URL:
  removing or moving that page breaks them. On the real product, pick the URL with that in mind (or
  bundle the page in the app).
- **Browser pop-out (`window.open`) was tried first and dropped:** a browser can't hide its own frame.

## When it comes back

1. Decide what the desktop app is for (floating timer only, or more), and write it in the spec.
2. Put the shell at the repo root (`desktop/` or `apps/desktop`), pointed at the real app, not the prototype.
3. Keep the core web app free of Tauri: one small platform module (`isDesktopApp`, `notify()`,
   deep links) that the desktop build fills in.
4. Bring back `desktop-link` (and its `[functions.desktop-link] verify_jwt = false` in
   `supabase/config.toml`), with the real app's origins in its CORS list.
5. Re-add the release workflow and the `TAURI_SIGNING_PRIVATE_KEY` secret; sign the builds.
6. Update the Privacy Policy / Terms (desktop app, GitHub or app stores as providers) and the guide.
