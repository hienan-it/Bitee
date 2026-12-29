# Bitee — Git workflow & releases

How code moves from a task to a deployed version. Decision record: [ADR 004](./adr/004-version-branches.md).

## Branches

| Branch | What it holds | Created from | Changes by |
|---|---|---|---|
| `main` | Version **0.0.0**, the foundation baseline. Frozen: never changes again | — | nothing |
| `version/X.Y.Z` | One version in progress, then released. Example: `version/0.0.1` | The previous version branch, at its release tag (`version/0.0.1` from `main`) | Merged pull requests only |
| `feature/<task-id>` | One ROADMAP task. Example: `feature/P0-6`, `feature/P1-1` | The current version branch | Commits |

```mermaid
gitGraph
    commit id: "0.0.0"
    branch version/0.0.1
    branch feature/P0-6
    commit id: "CD"
    checkout version/0.0.1
    merge feature/P0-6 tag: "v0.0.1"
    branch version/0.1.0
    branch feature/P1-1
    commit id: "dish API"
    checkout version/0.1.0
    merge feature/P1-1
    commit id: "..." tag: "v0.1.0"
```

## Versions and ROADMAP tasks

| Version | Branch | Tasks | Tag |
|---|---|---|---|
| 0.0.0 | `main` | P0-1 … P0-5, P0-7 (foundation) | `v0.0.0` |
| 0.0.1 | `version/0.0.1` | P0-6 (CD) | `v0.0.1` |
| 0.1.0 | `version/0.1.0` | Phase 1 (solo swiping) | `v0.1.0` |
| 1.0.0 | `version/1.0.0` | Phase 2 (polish & launch) | `v1.0.0` |
| 1.1.0 | `version/1.1.0` | Phase 5 (decide and find a place) | `v1.1.0` |
| 1.2.0 | `version/1.2.0` | Phase 7 (cook at home) | `v1.2.0` |
| 1.3.0 | `version/1.3.0` | Phase 6 (taste and history) | `v1.3.0` |
| 1.4.0 | `version/1.4.0` | Phase 4 (Figma design) | `v1.4.0` |

Each version has its own progress & plan file in [`docs/releases/`](./releases/), created when the version starts.

## Step by step

### Start a version

```bash
git fetch origin
git switch -c version/0.1.0 origin/version/0.0.1   # previous version branch, at its tag
git push -u origin version/0.1.0
```

Add `docs/releases/v0.1.0.md` (goal, exit criteria, task list) as the version's first pull request.

### Work on a task

```bash
git switch -c feature/P1-1 origin/version/0.1.0
# commit with Conventional Commits: feat(dish): ..., test(dish): ...
git push -u origin feature/P1-1
```

Open a pull request **from `feature/P1-1` into `version/0.1.0`** (not into `main`). CI runs on the pull request; merge only when it is green. Tick the task in `docs/ROADMAP.md` and update the version's release file in the same pull request. Delete the feature branch after the merge.

One task = one feature branch. A task too large for one pull request is split into ROADMAP sub-tasks first (`P1-2a`, `P1-2b`).

### Release a version

1. Every task of the version is merged and CI is green on `version/X.Y.Z`.
2. The release file in `docs/releases/` is final (what shipped, what moved to a later version).
3. Tag the tip of the version branch and push the tag:

```bash
git switch version/0.0.1 && git pull
git tag -a v0.0.1 -m "Bitee v0.0.1"
git push origin v0.0.1
```

The tag triggers the deploy workflow (P0-6). Tags are only ever created on version branches, never on `feature/*`. Claude creates or pushes tags only when asked.

The version branch stays as it is after its tag; the next version starts from it.

### Fix a released version

Default: fix it in the version in progress (a `feature/` branch for a new ROADMAP task) and ship it with that version. Only if a fix cannot wait for the next version: branch `version/X.Y.(Z+1)` from the released tag, fix through a pull request, tag it, then merge that fix forward into the version in progress.

## CI

`.github/workflows/ci.yml` runs on every pull request and on every push to `main` or `version/**`. A release tag is only cut from a version branch whose latest CI run is green.

## Not in this workflow

- Direct pushes to `version/*` (everything goes through a pull request).
- Rewriting history on `main`, `version/*` or after a tag is pushed.
