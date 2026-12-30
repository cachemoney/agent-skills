---
name: to-wave-tickets
description: Label GitHub issues as wave-ready candidates or create wave-bound tickets for the Machinist parallel-planner wave pipeline (concurrent file-disjoint implementer jobs, one PR per issue). Use when the user says wave-ready or to-wave-tickets, asks to stage issues for a wave, or runs to-tickets for work intended to execute as a concurrent wave.
license: MIT
metadata:
  author: cachemoney
---

# to-wave-tickets

`wave-ready` marks a fully specified issue as a candidate for the Machinist
`parallel-planner` pipeline, which batches up to three pairwise file-disjoint
issues into one approved wave of concurrent implementer jobs, each delivering
its own pull request with `Closes #<N>`. An issue carries exactly one dispatch
label — `wave-ready` or `ready-for-agent`, never both: the planner skips any
wave candidate that also has `ready-for-agent`, and the control-plane poller
picks up any `ready-for-agent` issue individually within about 45 seconds.

Pick the mode: creating new tickets with `to-tickets` for wave execution is
Mode 1; staging issues that already exist is Mode 2.

## Mode 1 — wave-bound tickets via to-tickets

Run `to-tickets` as usual and instruct it to apply `wave-ready` instead of
`ready-for-agent`; to-tickets defers label choice when instructed. Shape the
ticket set before labeling:

1. Hold every ticket to the `ready-for-agent` bar — fully specified,
   AFK-ready. The planner verifies structure, never specification quality.
2. Publish tickets in dependency order, blockers first, so every `blocked_by`
   edge references a real issue. A ticket that blocks another published ticket
   gets `ready-for-agent`; only dependency-graph leaves get `wave-ready`.
3. Tickets in repositories outside the wave-allowed list get
   `ready-for-agent` or `ready-for-human` instead.

Done when every published ticket carries exactly one dispatch label and each
`wave-ready` choice has a one-line reason naming the files that keep it
file-disjoint from its wave-mates.

## Mode 2 — staging existing issues

For each named issue, verify the candidate invariants with read-only `gh`
commands — the same checks `validate-plan.sh` re-runs at wave approval:

1. `gh issue view <n> --json state,labels,blockedBy` — state open, zero open
   `blockedBy` entries (an edge pointing at a closed issue does not block).
2. `gh api --paginate repos/<owner>/<repo>/issues/<n>/timeline` — no
   cross-referenced event whose source is an open pull request.
3. Apply `wave-ready`, removing `ready-for-agent` when present so the pair
   never coexists. Skip issues that fail an invariant and report the planner's
   machine-friendly reasons: `blocked_by:#<n>`, `linked_open_pr:#<n>`,
   `closed`, `not_fully_specified`.

Done when every named issue is labeled or skipped with a reason, reported
back as a compact table (issue, decision, reason).

## Wave-allowed repositories

Wave dispatch honors the Wave Dispatcher allowlist: `cachemoney/tools`,
`cachemoney/agent-skills`, and `cachemoney/picture-book-studio` take automatic
waves; `cachemoney/homelab-infra` takes manual `infra-gated` waves of one
issue; `cachemoney/misc` is rejected server-side. If waves do not dispatch,
check `WAVE_ALLOWED_REPOS` in `gitops/platforms/machinist/README.md` of
`cachemoney/homelab-infra` — it is the source of truth for this list.

## After labeling

Labeling dispatches nothing by itself. A `parallel-planner` run proposes the
wave and pauses at a 72-hour human approval gate; on wave-opted-in
repositories, merging a wave pull request drains into the next planner run
automatically. Name the launch path that applies to the repository at hand so
the user knows what happens next.
