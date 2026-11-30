# MUSE SESSION REPORT — how often did Wonder ask Douglas, and why?
#
#   python tools/muse_session_report.py            (newest Muse session)
#   python tools/muse_session_report.py <session.jsonl | session dir>
#
# The Wonder playbook (§6d, §6g) asks every sitting to "check the approval
# budget like a test". Until v9.62 there was no tool to do it, so it was
# done by hand once (Claude, 2026-10-13/14) and found:
#   - 167 prompts in the v8.75-v9.10 sitting, 41 in v9.28-v9.38;
#   - EVERY shell call escalated (exFAT D: defeats the sandbox), and an
#     escalated call is offered only "Allow once" / "Reject": never
#     "always", never a prefix rule, and the LLM judge never sees it.
# This prints the same measurements for any session, read-only.
import json, os, sys, glob, statistics
from collections import Counter

try:
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass

ROOT = os.path.join(os.path.expanduser('~'), '.local', 'share', 'muse', 'sessions')


def newest():
    files = glob.glob(os.path.join(ROOT, '*', '*', '*', '*', 'session.jsonl'))
    if not files:
        sys.exit(f'no Muse sessions under {ROOT}')
    return max(files, key=os.path.getmtime)


def main():
    arg = sys.argv[1] if len(sys.argv) > 1 else newest()
    path = os.path.join(arg, 'session.jsonl') if os.path.isdir(arg) else arg
    req, rows, profile = {}, [], None
    escalated = judged = 0
    choice_sets = Counter()
    for line in open(path, encoding='utf-8'):
        try:
            r = json.loads(line)
        except Exception:
            continue
        p = r.get('payload')
        if not isinstance(p, dict):
            continue
        if r.get('payload_type') == 'runtime.session.permission_profile_committed' or 'resolved_snapshot' in p:
            snap = p.get('resolved_snapshot') or {}
            profile = f"{(p.get('source') or {}).get('id')} approval={snap.get('approval')} reviewer={snap.get('reviewer')}"
        e = p.get('event')
        if not isinstance(e, dict):
            continue
        ts = (r.get('recorded_at') or 0) / 1e6
        k = e.get('kind')
        if k == 'requested' and 'pending_action_id' in e:
            raw = e.get('raw_args') or ''
            esc = 'require_escalated' in raw
            escalated += esc
            cmd = ((e.get('approval_subject') or {}).get('raw_command') or e.get('tool_name') or '')
            choices = tuple(c.get('choice_id') for c in (e.get('available_choices') or []))
            choice_sets[choices] += 1
            req[e['pending_action_id']] = (ts, cmd, esc)
        elif k == 'decision_applied' and e.get('pending_action_id') in req:
            t0, cmd, esc = req.pop(e['pending_action_id'])
            by = e.get('policy_result')
            rows.append((t0, ts - t0, e.get('decision'), esc, cmd, e.get('amendment')))
    print(f'session: {path}')
    print(f'profile: {profile}')
    if not rows:
        print('no approval prompts reached a decision. (That is the goal.)')
        return
    rows.sort()
    gaps = [b[0] - a[0] for a, b in zip(rows, rows[1:])]
    waits = [w for _, w, *_ in rows]
    persisted = sum(1 for r in rows if r[5])
    same = Counter(r[4][:120] for r in rows).most_common(5)
    span_h = (rows[-1][0] - rows[0][0]) / 3600 if len(rows) > 1 else 0
    print(f'prompts decided: {len(rows)}  (escalated {escalated})  over {span_h:.1f} h')
    if gaps:
        print(f'interval between prompts: median {statistics.median(gaps) / 60:.1f} min, '
              f'shortest {min(gaps) / 60:.1f} min  (target: a pleasant long interval, >= 30 min median)')
    print(f'time Douglas spent being waited on: {sum(waits) / 60:.0f} min total, longest {max(waits) / 60:.0f} min')
    print(f'decisions that persisted a rule (amendment): {persisted}')
    print('choices offered:')
    for c, n in choice_sets.most_common():
        print(f'  {n:4}  {c}')
    print('most repeated commands:')
    for c, n in same:
        print(f'  {n:4}  {c}')
    # STUCK SIGNS (v9.72): what failed or was refused, grouped, with the fix
    # the playbook names for each (§6h). Muse's own reminder agent declining
    # to double-start ('skip_if_running') is internal and left out.
    fixes = [
        ('no exact match', 'edit anchors retyped: copy them from a fresh read_file of that region (§6h.1)'),
        ('not valid UTF', 'a PowerShell `>` log is UTF-16: write logs from go.sh (bash), §6h.2'),
        ('cannot find the file', 'a guessed path: search/glob first, never guess (§6h.3)'),
        ('outside the workspace', 'file tools stop at the workspace: ask, or leave the root sync to Claude (§6h.4)'),
        ('base instructions', 'that workflow/subagent launch is unsupported on this provider: do it inline (§6h.5)'),
        ('quota', 'the quota window: keep the handoff warm, ship at every green battery (§6h.6)'),
        ('did not start responding', 'a provider hiccup: retry once, then write the handoff (§6h.6)'),
    ]
    stuck = Counter()
    for line in open(path, encoding='utf-8'):
        if '"failed"' not in line:
            continue
        try:
            e = (json.loads(line).get('payload') or {}).get('event') or {}
        except Exception:
            continue
        if e.get('kind') == 'failed':
            why = str(e.get('reason', ''))
            for key, fix in fixes:
                if key.lower() in why.lower():
                    stuck[fix] += 1
                    break
    if stuck:
        print('stuck signs (fix in the playbook):')
        for fix, n in stuck.most_common():
            print(f'  {n:4}  {fix}')
    if escalated and all('local_persistent' not in str(c) and 'always' not in str(c) for c in choice_sets):
        print('\nVERDICT: every prompt was escalated and offered no "always" choice -> persistence was impossible.')
        print('         Launch with the judged launcher (playbook §6g) so calls are judged, not escalated.')


if __name__ == '__main__':
    main()
