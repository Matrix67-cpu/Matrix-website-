# MATRIX Daily Quests

## Current implementation
- Daily B/A/S challenges are generated from published JSON exam banks only.
- Each published source exam contributes the configured number of questions; a level is not published if any source exam cannot contribute.
- Question snapshots and answer keys are stored in the database and are not exposed by the student question payload.
- One attempt per student per quest, with server-enforced deadlines and atomic server-side scoring.
- One-by-one and all-at-once solving modes are supported.
- Three daily challenge tiers (B/A/S) are generated from published JSON exam banks at Cairo midnight; the tiers are separate challenges and each contains multiple questions.
- Persistent in-app notifications, a 30-second toast, a quest leaderboard, XP/rank/streak progression, and admin reports are included.
- Students can mark one/all notifications as read, delete one, delete a selection, or clear the full notification inbox. Opening the center never marks notifications as read automatically.
- Students can reset their own quest progress, attempts, point ledger, and quest notifications to start over; their competition handle and all unrelated account/study data are preserved.
- Daily generation is scheduled for Cairo midnight using Supabase pg_cron.

## Current source-bank limitation
The existing exam banks do not contain verified question-level difficulty metadata. B/A/S currently represent configured question volume and reward levels, not a validated cognitive difficulty classification.

## Not included in this rollout
- Browser push notifications.
- AI-generated questions or AI difficulty analysis.
- Admin question editing/preview and configurable scoring/season controls.
- Question generation from unstructured PDFs, plain-text notes, or lecture files; only validated published JSON exam questions are currently used.
- Verified end-to-end interaction on a real student and admin device.

## Safety
- Do not expose answer keys or explanations before submission.
- Do not publish partial quests.
- Keep student identity private in public leaderboards; use the fixed competition handle.
- Keep detailed attempt reports restricted to administrators.
