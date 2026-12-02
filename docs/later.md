# To do later

Saved 2026-12-02, after the move to stint.now. None of these block testing.

## Before inviting people

- [ ] **Two-factor login** on Namecheap, Cloudflare, GitHub, Google, Resend and Vercel (Vercel also controls Supabase).
- [ ] **Abuse protection on email sign-in** (Cloudflare Turnstile + Supabase Attack Protection). Without it, bots can
  make Stint email any address and use up Resend's 100 emails a day.
  - Code: the Turnstile widget on the sign-in screen, passing `captchaToken` to `signInWithOtp`.
  - Dashboards: create the Turnstile widget in Cloudflare; switch CAPTCHA on in Supabase → Authentication → Attack Protection.
  - Ship the code before switching it on in Supabase, or email sign-in stops working.

## Once people rely on it

- [ ] **Backups.** Supabase's free plan has none, and it pauses a project after about a week without activity.
  Supabase Pro ($25/month) adds daily backups and removes the pause. Until then: a manual backup now and then.

## Cleanup

- [ ] Remove `https://stint-prototype.vercel.app/**` from Supabase → Authentication → URL Configuration (and from
  `supabase/config.toml` and the `delete-account` origins) once the old link isn't used any more.
