# boss-scheduled-push

A coding-agent eval task from [ugly-studio](https://github.com/Effective-Nihilists). The `main` branch is the starting state — the same fixture an agent sees on turn 0.

**Kind:** `feature`  •  **Tags:** `ugly-app`, `full-stack`, `cron`, `boss`

## Prompt

> Build a scheduled-push-notification feature in this ugly-app project.
> 
> Requirements:
> - A user can schedule a push notification to be delivered at a future time. Fields needed on each scheduled push: the target userId (their own id, or another user id they're allowed to target), a send-at timestamp, a title, a body, and a status (e.g. "pending" / "sent" / "failed"). Persist these in a new collection.
> - Add a cron task that runs every minute and delivers every pending push whose send-at time has passed. Use `pushSend` from `ugly-app` to deliver (the existing `sendPush` handler in server/index.ts is a reference for how to call it). After delivering, mark the record as sent (or failed).
> - Add authReq endpoints: schedule a new push, list my pending scheduled pushes, cancel one of my scheduled pushes.
> - Add a route at `/scheduled` with a simple UI to see pending scheduled pushes and create a new one (datetime + title + body input).
> - Follow the framework conventions in this repo: read server/index.ts (it already shows a dailyCleanup cron), shared/cron.ts (where cron task definitions live), shared/collections.ts, shared/api.ts, shared/pages.ts, client/allPages.ts.
> 
> Verify with `tsc --noEmit` before declaring done. Do not change anything in node_modules or package.json beyond what the feature requires.

## Success criteria

shared/collections.ts has a ScheduledPush collection (or similarly named) with targetUserId, sendAt, title, body, status fields and a zod type. shared/api.ts has three authReq endpoints (schedulePush, listMyScheduled, cancelScheduled — names may vary) with proper zod input/output. server/index.ts implements them. shared/cron.ts has a new cron task entry (e.g. every minute). server/index.ts registers a handler for that cron task that queries pending rows whose sendAt has passed, calls pushSend for each, and updates status. shared/pages.ts declares `/scheduled`; allPages.ts wires it; a page component exists. tsc --noEmit passes. Partial = missing the cron wiring even if CRUD is done.

## Budget

- Max turns: 35
- Max cost (USD): 2.5
- Timeout: 720s

## Branches

Each eval run pushes a branch named `<model-slug>-<unix-timestamp>` (e.g. `opus-4-7-1745764987`, `auto-1745765012`). Diff any branch against `main` to see what that model produced.

## Local run

```bash
npm install
npm test  # if defined — see package.json
```

## Grading

If `eval/check.ts` exists, the eval harness runs it after the agent finishes. It returns a deterministic pass/fail scorecard.
