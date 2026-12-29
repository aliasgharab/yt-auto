# yt-auto — owner role & merge permissions (2026-12-20)

## The owner's role

Ali is a high-level overseer, not a line-by-line reviewer. Reports to him stay at
that level: **what's working, what's broken and why, what the fix is, and the
major decisions**. Technical detail goes in commit messages and PR bodies, not
in chat, unless he asks.

## Standing permissions (no need to ask each time)

Agents working in this repo may, without asking:

- commit and push branches, open and update PRs, comment on and review PRs
  (`opencode.jsonc` allows these actions);
- **merge routine PRs by squash once CI is green** — bug fixes, docs, config and
  workflow changes that follow an already-agreed direction, with tests passing.
  Use `gh pr merge <n> --squash --auto --delete-branch` after confirming the
  `test` check is green (`gh pr checks <n>`). Repo auto-merge is enabled for this.
- push follow-up commits to an open PR branch (its author's branch) to fix CI.

`main` is deliberately **not** branch-protected: the nightly bot commits film
content and the budget meter straight to `main`, which protection would block.
The CI-green rule above is the gate instead of protection.

## Modal: OFF (owner, 2026-12-29)

The owner does not want Modal used. `toon.modal.voice` and `render` stay `false` in config.yaml; do not run it by hand either.
Voice goes to Kaggle's free T4, then the runner's CPU. The notes below only apply if the owner turns it back on.

- Workspace `kernelkids6`; local CLI profile `kernelkids6` (~/.modal.toml); CI secrets MODAL_TOKEN_ID/SECRET.
- **Owner rule: never any out-of-pocket charge.** Stay inside the Starter plan's $30/month free credits.
  `src/yt_auto/toon_modal.py` refuses Modal when `modal billing summary` shows any billed amount or this month's
  usage at `toon.modal.month_cap_usd` (9.5). Dashboard (2026-12-21): usage limit $10, spend limit $0, $30/mo credits.
- Usage vs the owner's estimate ($0.15-0.25 per video) is tracked in budget/modal.json (toon_modal.update_meter after
  every Modal job; weekly report line; at most one ntfy alert of each kind a month: avg > $0.30/video, or the month's pace > cap; the weekly line can lag one job behind billing).
- Once it is on again, agents may run without asking (allowlisted in .claude/settings.local.json): `modal billing *`, `modal app *`,
  `modal run`/`deploy`/`serve`, `modal volume *`, `modal container *`, `modal profile *`, `modal token info`,
  read-only listings. Check `modal billing summary` before and after any manual GPU run.
- Never leave anything running: no deployed apps with `min_containers`/keep-warm, no scheduled Modal functions;
  `modal app stop` anything left over. Raising the cap, a paid plan or another GPU type is an owner decision.

## Escalate first (summary + explicit approval before acting)

- anything that costs money, or changes public/private status, or touches
  credentials/secrets beyond the repo's existing secret setup;
- schedule/window strategy, platform or format/architecture changes;
- deletions or anything irreversible (history rewrites, branch/repo deletion);
- a PR whose checks are red, or where the right fix is genuinely unclear.

## Escalation format

Four lines at most: decision needed, options, your recommendation, risk.
Routine merged work is reported after the fact in the same high-level shape:
done / working / still broken / risk.
