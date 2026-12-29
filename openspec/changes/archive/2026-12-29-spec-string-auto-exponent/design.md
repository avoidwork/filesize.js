# Design

## Context

See proposal.md - Why. This is a spec-only change documenting behavior already
shipped in PR #495 (`fix: treat the string exponent "-1" as automatic throughout
formatting`). No runtime code changes are required.

## Goals / Non-Goals

**Goals:**
- Pin the string `"-1"` exponent auto-sentinel behavior in the `unit-standards`
  spec so it is regression-tested at the spec level.

**Non-Goals:**
- No runtime code changes; the behavior is already implemented.
- No new options or API surface.

## Decisions

**Add scenarios to the existing requirement rather than a new requirement.**
The string `"-1"` behavior is a facet of the existing "Forced exponent is clamped
and normalized" requirement, which already states "A string exponent MUST be
coerced to a number first." Extending that requirement with two scenarios (byte
and bits paths) keeps the behavior in one place and avoids a near-duplicate
requirement. Alternative considered: a new "String auto-sentinel" requirement —
rejected because it would fragment a single behavior across two requirements.

## Risks / Trade-offs

- [Spec-only change with no code] → No runtime risk. The scenarios were verified
  against the current implementation before writing (see proposal.md - Impact).

## Migration Plan

None. Spec-only change; no deployment or rollback required.
