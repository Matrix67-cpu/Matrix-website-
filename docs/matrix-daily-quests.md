# MATRIX Daily Quests

## Current implementation
- Daily B/A/S challenges are generated from published JSON exam banks only.
- Each published source exam contributes the configured number of questions; a level is not published if any source exam cannot contribute.
- Question snapshots and answer keys are stored in the database and are not exposed by the student question payload.
- One attempt per student per quest, with server-enforced deadlines and atomic server-side scoring.
- One-by-one and all-at-once solving modes are supported.
- Persistent in-app notifications, a 30-second toast, a quest leaderboard, XP/rank/streak progression, and admin reports are included.
- Daily generation is scheduled for Cairo midnight using Supabase pg_cron.

## Current source-bank limitation
The existing exam banks do not contain verified question-level difficulty metadata. B/A/S currently represent configured question volume and reward levels, not a validated cognitive difficulty classification.

## Not included in this rollout
- Browser push notifications.
- AI-generated questions or AI difficulty analysis.
- Admin question editing/preview and configurable scoring/season controls.
- Verified end-to-end interaction on a real student and admin device.

## Safety
- Do not expose answer keys or explanations before submission.
- Do not publish partial quests.
- Keep student identity private in public leaderboards; use the fixed competition handle.
- Keep detailed attempt reports restricted to administrators.
