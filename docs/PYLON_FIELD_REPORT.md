# Pylon field report: Riders of the Nine Planes

For the people at hypolayer. Written 2026-12-22 by Claude at Douglas P. Stoothoff's request, while pushing this game to
git.hypolayer.com with Pylon 0.4.9 (built 2026-12-19) on Windows 11. It goes with Cold Return's report
(github.com/istaivan/cold-return, docs/PYLON_FIELD_REPORT.md), which has the root cause of the missing Claude context.
Douglas pushed this one "for amusing fun", expecting it to fail in many ways. Each attempt is recorded below as it
happened. Everything here was observed, not guessed; where the cause is unknown, it says so.

## The repository, before Pylon

Riders of the Nine Planes is a Steam roguelike, version 12.51.0, built over months by many AI seats. Its three
commits (2026-11-30 00:05 to 00:28 PT) were made by gitrepadd, a plain-git publisher, three weeks before Pylon was
installed, so none of them can carry Pylon context. It tracks 8,057 files in a 592 MB pack, public on GitHub as
istaivan/riders-of-the-nine-planes. The tool used was pylonadd (D:\DPS PylonADD, made by Douglas with Claude):
doctor, safety scan, `pylon commit` if anything changed, `pylon push` to GitHub, then hypolayer.

## Attempt 1: 2026-12-22, 07:14:47 to 07:20:14 PT (5 min 27 s), exit 1

1. **Pylon sees part of each agent's sessions, and none of four agents.** pylonadd's doctor counts each agent's own
   transcripts that mention this folder and compares them with `pylon session diff`:

   | Agent | Session files here | Pylon sees |
   |---|---|---|
   | Grok Build | 214 | not captured |
   | Antigravity | 61 | 57 |
   | Codex CLI | 29 | 18 |
   | Freebuff (Codebuff) | 10 | not captured |
   | Copilot | 5 | 1 |
   | Claude Code | 1 | 0 (Windows folder-name decoding; Cold Return report, failure 1) |
   | Cursor | 1 | not captured |

   Grok Build alone holds 214 of the 321 session files. The cause of the partial Codex, Antigravity and Copilot counts
   was not investigated.
2. **`pylon push` to GitHub started a backfill to hypolayer, and the recorder dropped batches.** Pushing to the
   GitHub remote (not hypolayer) began a "repo backfill" of session events to git.hypolayer.com. Over three minutes
   it logged 33 lines of `WARN Recorder queue full: dropping recording batch` (07:17:15 to 07:20:06). Cold Return saw
   the same warning in a dry run (its failure 4); here it happened on a real push.
3. **The backfill timed out and gave up after one retry.** Then:
   `WARN send failed; retrying in smaller batches error="POST /api/pylon/v1/session-events: ... context deadline
   exceeded" events=100 nextSize=50`, followed at once by `pylon: repo backfill skipped: context deadline exceeded`.
   It announced smaller batches but skipped the backfill instead of sending them. Whether any events reached the
   server is unknown.
4. **The push still exited 0.** Git answered "Everything up-to-date" and pylon exited 0 after dropping batches and
   skipping the backfill, the same silent success as Cold Return's failure 2.
5. **The repository request could not be filed.** hypolayer has no istaivan/riders-of-the-nine-planes, and accounts
   cannot create repositories (Cold Return's failure 6), so pylonadd signs in to the web form. The sign-in failed
   because the password pylonadd keeps in Windows Credential Manager did not match the account's (see attempt 4 for
   which password it was). That part is ours, not hypolayer's. It does show the cost of a web-only request: a valid
   Pylon token was in hand the whole time, and it cannot file one.

## Attempt 2: 2026-12-22, 07:22:21 to 07:23:23 PT (62 s), exit 1

This attempt committed attempt 1's report (6c57158, through `pylon commit`) and pushed it to GitHub.

1. **The new commit carries no context.** Pylon registered 6c57158, then skipped it on push: "no prompt uuid ...
   (session has no ingested prompt)". The Claude Code session that wrote and committed it is never ingested on
   Windows (Cold Return's failure 1), so a commit made by Pylon, in a Pylon repository, minutes after a Pylon push,
   still has nothing attached. The push exited 0 again.
2. **No backfill this time.** No queue-full warnings and no timeout. Whether attempt 1's backfill is now marked done,
   or was simply not retried, is unknown; nothing told us.
3. **The request still could not be filed.** Same out-of-date stored password as attempt 1.

## Attempt 3: 2026-12-22, 07:37:09 to 07:37:32 PT (23 s), exit 1

Douglas stored his current password at 07:36:36. Attempt 3 committed attempt 2's notes (be722b5; both new commits
skipped on push, "no prompt uuid", as in attempt 2) and pushed them to GitHub. The web sign-in was refused again, and
one diagnostic sign-in got hypolayer's own answer: "Username or password is incorrect." We guessed a typo at the
hidden prompt; attempt 4 shows the real cause. Either way it is ours, not hypolayer's: pylonadd's store step now
asks twice and checks the password with hypolayer before keeping it. The only hypolayer side to it is the
same as before: a repository request needs the web password even though a valid Pylon token was already in hand.

## Before attempt 4: the password

With the new checked store step, hypolayer accepted the first password Douglas ever made for the account, the
night before. The account had kept it all along; the passwords stored for attempts 1 to 3 were later ones it never
had. Nothing on hypolayer's side was wrong here.

## Attempt 4: 2026-12-22, 07:40:59 to 07:41:23 PT (24 s), exit 0

Attempt 4 committed attempt 3's notes (e785b75; three commits now skipped on push, "no prompt uuid") and pushed
them to GitHub. The web sign-in worked, and pylonadd filed the repository request: an import of
https://github.com/istaivan/riders-of-the-nine-planes, which is public, 606 MB. hypolayer answered "Request sent.
You'll see it here once an admin reviews it." It now waits for an admin, as Cold Return's did. A watcher checks
every 10 minutes and runs pylonadd once the repository appears.

## What comes next

Once an admin approves the request, hypolayer imports the GitHub repository and pylonadd pushes this report's
latest commit through `pylon push`. Cold Return's request took 8 h 17 min to approve (20:45 to 05:02 PT); whether a
606 MB import goes through is the next thing to see. Later attempts will be added here.
