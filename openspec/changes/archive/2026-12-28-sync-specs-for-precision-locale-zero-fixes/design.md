# Design

## Context

The three behaviors described in proposal.md are already implemented and shipped in v11.0.42 (PRs #478, #477, #476, #491). This change is a spec-sync only: it updates the OpenSpec deltas to describe the current behavior so the specs remain the source of truth. No source code changes are required.

## Goals / Non-Goals

**Goals:**
- Update the `zero-handling`, `number-formatting`, and `locale-formatting` specs to reflect the shipped behavior.
- Keep each delta focused on the observable behavior change, with scenarios verified against the live implementation.

**Non-Goals:**
- No implementation changes — the behavior is already in `src/filesize.js` and `src/helpers.js`.
- No new capabilities or new spec files beyond the three modified ones.
- No changes to the other specs (`bigint-precision`, `full-form-names`, `input-validation`, `output-formats`, `partial-application`, `unit-standards`), which are unaffected by these fixes.

## Decisions

- **Use MODIFIED for `zero-handling`**: The existing "Zero applies custom symbols and full forms" requirement's behavior changed (forced exponent now selects the unit). Per the delta workflow, the full requirement block is copied and edited to reflect the new behavior, preserving all existing scenarios and adding new ones for the forced-exponent case.
- **Use ADDED for `number-formatting` and `locale-formatting`**: These introduce new requirements (precision-before-round ordering with a forced exponent; locale fraction-digit preservation) without changing existing requirement text. Adding new requirements avoids losing detail at archive time.
- **Verify every scenario against the implementation**: Each scenario's expected output was confirmed by running the actual `filesize()` calls before writing the spec, per the project's rule that scenarios must use concrete, verifiable examples.

## Risks / Trade-offs

- [Spec drift if a scenario is inaccurate] → Mitigated by verifying every scenario against the live implementation before writing.
- [Archive-time loss of detail for MODIFIED requirements] → Mitigated by copying the entire existing requirement block and editing it in place, rather than trimming.
