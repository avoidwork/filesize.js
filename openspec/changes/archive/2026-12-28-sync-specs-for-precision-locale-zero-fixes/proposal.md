# Proposal

## Why

Three fixes merged today changed observable behavior that the existing specs do not yet describe: a forced exponent now selects the unit for a zero input, precision is applied before round when a forced exponent is set, and the locale formatter keeps the fraction digits that `round` or `precision` request. The specs must be synced so they remain the source of truth for the shipped behavior.

## What Changes

- **zero-handling**: Document that a forced `exponent` selects the unit for a zero input. Only an automatic exponent takes the base-unit shortcut.
- **number-formatting**: Document that `precision` is applied before `round` when a forced exponent is set, and that the value is rounded once when the integer part exceeds the requested precision.
- **locale-formatting**: Document that the locale formatter raises its fraction-digit limit when `round` or `precision` requests more than the default 3 digits, while `localeOptions` can still set a lower limit.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `zero-handling`: Forced exponent selects the unit for a zero input.
- `number-formatting`: Precision is applied before round with a forced exponent.
- `locale-formatting`: Locale formatter keeps the fraction digits requested by round or precision.

## Impact

- **Affected code**: `src/filesize.js` (zero handling, precision ordering), `src/helpers.js` (locale fraction digits, padding).
- **API**: No breaking changes. These are behavior corrections already shipped in v11.0.42.
- **Dependencies**: No new dependencies.
- **Tests**: Behavior already covered by the tests added in PRs #478, #477, #476, and #491; no new tests required.
