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
