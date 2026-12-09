# ACCOUNT BOUNDARY — READ FIRST, NEVER VIOLATE

This project (remake of selira.ai — 18+ NSFW AI companion platform) is
**NSFW dev/testing work**. It is bound to exactly one GitHub account:

- **`youandinotai`** — the ONLY account this project may ever use, if and when
  shipping is ever enabled.

## ABSOLUTE RULE — MISSION > ANY NSFW TEST BOTS

- **The mission account** is Josh's PUBLIC mission account: helping kids in hospitals.
- The mission account must NEVER touch this project or any NSFW content, testing,
  bots, assets, copy, URLs, or metadata — not a repo, fork, star, commit,
  branch name, package, payment, or commit author/email. Not indirectly either
  (no shared repos, no orgs, no workflow triggers, no deploys that mention it).
- The two accounts never cross paths. **Mission > any NSFW test bots.**
  Violating this is the single worst mistake an agent can make here.

## Current state (per Josh, 2026-11-17)

- **Local only.** No Vercel deploy, no passcode gate needed yet, no sign-in.
- Git may be used locally, **private only**, and this project stays separate
  from `D:\Trolly` (the Trolly agent workspace).
- If/when shipping is enabled later: repo owner = `youandinotai`, private,
  passcode ON. Re-verify with `gh auth status` before any push that the active
  account is `youandinotai` — abort on any other account.

## Pre-ship checklist (only when Josh asks to ship)

1. `gh auth status` → active account MUST be `youandinotai`.
2. `git config user.email` in this repo MUST NOT reference the mission account or the
   kids' mission in any form.
3. Repo name/description/README must contain zero mission references.
4. Never push to any remote owned by or linked to the mission account.
