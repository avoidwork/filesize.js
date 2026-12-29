# Proposal

## Why

PR #495 fixed a bug where a string `"-1"` exponent was not treated as the automatic
unit-selection sentinel, so `filesize(999999, {exponent: "-1"})` returned `"1000 kB"`
instead of `"1 MB"`. The code fix is merged, but the `unit-standards` spec only
documents string coercion for a *forced* exponent (`"1"`); it never locks in the
`"-1"` string auto-sentinel behavior that the fix restored. This change closes that
spec gap so the behavior is pinned and regression-tested.

## What Changes

- Add a scenario to the `unit-standards` spec's "Forced exponent is clamped and
  normalized" requirement documenting that a string `"-1"` exponent is treated as
  the automatic sentinel, matching the numeric `-1` behavior.
- Add a scenario covering the bits path, where the string `"-1"` auto-sentinel must
  still auto-increment the unit (the case that was previously broken).
- No runtime code changes — this is a spec-only change documenting behavior already
  shipped in PR #495.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `unit-standards`: extend the "Forced exponent is clamped and normalized"
  requirement with scenarios for the string `"-1"` auto-sentinel, covering both the
  byte and bits paths.

## Impact

- **Code:** None. Behavior already implemented in `src/filesize.js` (PR #495).
- **Specs:** `openspec/specs/unit-standards/spec.md` gains two scenarios.
- **Tests:** No new unit tests required — the behavior is already covered by the
  tests added in PR #495. This change pins the behavior at the spec level.
- **Dependencies:** None.

## Non-goals

- Not changing how any other string exponent value is coerced.
- Not adding new runtime behavior or options.
- Not modifying the `number-formatting`, `bigint-precision`, or
  `partial-application` specs, which are unaffected.
