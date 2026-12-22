# ADR 004: One branch per version, main frozen at 0.0.0

## Status
Accepted

## Context
Until 0.0.0 every task was merged straight into `main`, and `CLAUDE.md` said a `vX.Y.Z` tag on `main` triggers the deploy. The owner wants each version to live on its own branch, tasks on per-task branches, and a tag at the end of each version that drives the deploy.

## Decision
- `main` holds version 0.0.0 and is frozen after it.
- Each version has a branch `version/X.Y.Z`, created from the previous version branch at its release tag (`version/0.0.1` from `main`).
- Each ROADMAP task has a branch `feature/<task-id>` (e.g. `feature/P1-1`) from the current version branch, merged back through a pull request once CI is green.
- When every task of a version is merged, its branch tip is tagged `vX.Y.Z`; the tag triggers the deploy.
- CI also runs on pushes to `version/**`.
- Urgent fixes to a released version use `version/X.Y.(Z+1)` from its tag; otherwise fixes ship with the version in progress.

Full procedure: [`docs/WORKFLOW.md`](../WORKFLOW.md).

## Consequences
- Every version stays reproducible as a branch and a tag; going back to v0.1.0 is `git switch version/0.1.0`.
- `main` no longer shows the latest code. GitHub shows the default branch on the repository page, so the owner may want to set the default branch to the latest released version branch in the repository settings, so portfolio visitors see the current README.
- Pull requests need CI on their base branch, hence the `version/**` trigger.
- Opening pull requests from the command line needs the GitHub CLI (`gh`) with a logged-in account; without it, pull requests are opened from the link `git push` prints.
