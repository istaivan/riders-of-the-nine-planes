# Astra — 11.93, completing Fable

2026-11-10. User: resume Fable precisely, recover all agent histories, finish its immediate work and ship 11.93; then explicitly cautioned against the rate of usage that exhausted Fable.

## Recovered point

Fable's newest parent session is `222c387f-681a-4ba0-8377-78e69edccd43`, not the earlier 11.92 closeout. Its last immediate request: fit all splash headings horizontally, find orphaned promises across agent histories, keep design stable during Valve review. Five history readers stopped at the same quota boundary. Their extracts survive in `_out/claude-v1193/hist/`. Its splash measurement also completed: `_out/claude-v1193/fit_before.txt`, two failures at the real window and nine at the minimum width. No probe, battery or release was still running at takeover.

## 11.93 changes

- `drawSplashHeading` measures the actual font and shrinks only headings that exceed the canvas width minus 64px. Complete text retained, 40px retained where it fits. One renderer covers the whole deck.
- Fable's existing, unapplied `_out/graft_understeam_v1193.py` checked clean and was applied: dedicated field controller actions and labels, Steam-only outbound-link suppression, Deck/Big Picture fullscreen and pad labels, allocation/March alignment, 9px captions, tactician hint separation.
- Mobile's selfCheck now checks the field mapping; the packed smoke exposes it as `checks.fieldPad`.
- `tools/v1193_harness.mjs` feeds Gamepad edge events through actual key listeners and verifies the resulting battle state. Fixture corrections: the start state is `cut3d.started`, selected units' pace is `unit.pace`, and essence belongs to `Game`, not `player`.
- All versioned import URLs move with 11.93; the generated tally is regenerated.

## Proof and release

- `_out/astra-v1193/fit_after.txt`: 118 page/size cases plus DONE; zero spills. Full deck, real fonts, top and bottom scroll positions, real window and 960px minimum. Images under `shots-fit-after`.
- `_out/astra-v1193/field_checks3.log`: V1193 OK, live Game key listeners.
- Full battery: `_out/battery-v1193/SUMMARY`. Valve/static logs under `_out/astra-v1193/`.
- Release: `tools/ship.sh 11.93`; `_out/release-v11_93.sha256` is authoritative. Do not claim a ship merely because this breadcrumb exists. The new ASAR verifier carries previous checks and compares changed source files byte for byte against the packed text.
- Nothing uploaded. Physical controller/Deck/Proton testing is still unverified. Partner settings and actual submitted-build state are not established by a local probe.

## Remaining work, recorded before shipping

`docs/HISTORY_RECOVERY_v11_93.md` inventories all five preserved stores and Fable's 55 candidate topics with current source leads. It is deliberately not called a completed semantic audit. Continue from those extracts, especially the remaining original asks and closings, without repeating store discovery. Reconcile newer ledger rows before reviving old deferrals. Keep the existing design gates intact. Steam paste-sheet counts and Cloud-path claims need reconciliation against the readiness document.

## Operational lesson

Do not rewrite the shared go.sh while its shell is still running: Bash can read the new tail after a long command returns. Here the visual job finished and left its pictures and DONE report, but the changed tail caused a shell EOF before collection. Collection was rerun separately; no build or image was overwritten. Use an immutable job script or an exec at the runner's final line for a long task.

RAM release this sitting: 15.5 GB available -> 20.3 GB (+4.8 GB); relayed in chat. Fable's preserved prior receipt was 12.6 -> 20.6 GB. Usage was checked during recovery and scope was frozen before the release phase.
