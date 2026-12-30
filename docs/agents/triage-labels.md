# Triage Labels

The skills speak in terms of five canonical triage roles. This file maps those roles to the actual label strings used in this repo's issue tracker.

| Label in mattpocock/skills | Label in our tracker | Meaning                                  |
| -------------------------- | -------------------- | ---------------------------------------- |
| `needs-triage`             | `needs-triage`       | Maintainer needs to evaluate this issue  |
| `needs-info`               | `needs-info`         | Waiting on reporter for more information |
| `ready-for-agent`          | `ready-for-agent`    | Fully specified, ready for an AFK agent  |
| `ready-for-human`          | `ready-for-human`    | Requires human implementation            |
| `wontfix`                  | `wontfix`            | Will not be actioned                     |

When a skill mentions a role (e.g. "apply the AFK-ready triage label"), use the corresponding label string from this table.

Edit the "Label in our tracker" column to match whatever vocabulary you actually use.

## Machinist wave label

This repository is onboarded to Machinist, the issue-driven software factory. Besides the five triage roles, one dispatch label exists:

| Label        | Meaning                                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `wave-ready` | Fully specified issue offered as a candidate for a `parallel-planner` wave — up to three file-disjoint issues implemented concurrently, one pull request each with `Closes #<N>`. |

Rules:

- An issue carries exactly one dispatch label: `wave-ready` or `ready-for-agent`, never both. The planner skips wave candidates that also carry `ready-for-agent`, and the Machinist control plane picks up any `ready-for-agent` issue individually within about 45 seconds.
- `wave-ready` holds the same bar as `ready-for-agent` (fully specified, AFK-ready); the planner verifies structure — open, unblocked, no linked open pull request — never specification quality.
- An issue with open `blocked_by` dependencies gets `wave-ready` only after its blockers close; blocked candidates are skipped at planning time.
- Labeled issues wait for a `parallel-planner` run and a human wave approval. Merging a wave pull request in this repository also drains into the next planner run automatically.

Use the `to-wave-tickets` skill to create wave-bound tickets or stage existing issues as wave candidates.
