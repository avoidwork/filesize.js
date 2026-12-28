# number-formatting Specification

## Purpose

Captures the rounding, precision, and padding behaviors that were hardened by
the audit-fix and precision changes: separator/pad truncation, BigInt
precision and unit-boundary detection, the restricted `roundingMethod` set,
and the guarantee that precision output never uses scientific notation.

## Requirements

### Requirement: Padding truncates excess decimal places with separator
When both `separator` and `pad` options are set, the formatted value MUST be truncated to the specified `round` decimal places before the separator is applied, ensuring the output never exceeds the requested precision.

#### Scenario: Truncate excess decimals with separator and pad
- **WHEN** `filesize(1234.567, {separator: ",", pad: true, round: 2})` is called
- **THEN** the result is `"1,23 kB"` (value rounded to 2 decimals, separator applied)

#### Scenario: Pad with fewer decimals than round
- **WHEN** `filesize(1234.5, {pad: true, round: 2})` is called
- **THEN** the result is `"1.23 kB"` (padded with trailing zero)

#### Scenario: Separator without pad still works
- **WHEN** `filesize(1234.567, {separator: ",", round: 2})` is called
- **THEN** the result is `"1,23 kB"` (separator applied, no padding)

### Requirement: BigInt inputs preserve precision above Number.MAX_SAFE_INTEGER

When a `bigint` is passed to `filesize()`, the system SHALL preserve precision for values above `Number.MAX_SAFE_INTEGER` (2^53 - 1). The `+1` in `BigInt(2 ** 53 + 1)` MUST NOT be silently dropped by `Number()` coercion.

#### Scenario: BigInt above 2^53 preserves the increment
- **WHEN** `filesize(BigInt(2 ** 53 + 1), {round: 15})` is called
- **THEN** the result differs from `filesize(BigInt(2 ** 53), {round: 15})`

#### Scenario: BigInt just below 2^53 is unchanged
- **WHEN** `filesize(BigInt(2 ** 53 - 1))` is called
- **THEN** the result is accurate and matches the expected value

### Requirement: BigInt unit boundary detection is accurate

The system SHALL detect unit boundaries for `bigint` inputs using `bigint` arithmetic, not `Number()` rounding. A `bigint` value clearly below a unit boundary MUST NOT round up across it.

#### Scenario: BigInt clearly below 1 YB reports ZB
- **WHEN** `filesize(BigInt(10 ** 24 - 10 ** 21))` is called
- **THEN** the result reports the value in ZB (exponent 7), not YB (exponent 8)

#### Scenario: BigInt clearly below 1 YiB reports ZiB
- **WHEN** `filesize(BigInt(1024 ** 8 - 1024 ** 7), {standard: "iec"})` is called
- **THEN** the result reports the value in ZiB (exponent 7), not YiB (exponent 8)

### Requirement: Rounding method is restricted to supported values

The `roundingMethod` option MUST be one of `round`, `floor`, or `ceil`. Any other value MUST throw `TypeError` with the message `"Invalid rounding method"`.

#### Scenario: Unsupported Math function throws

- **WHEN** `filesize(1536, {roundingMethod: "sqrt"})` is called
- **THEN** a `TypeError` is thrown with message `"Invalid rounding method"`

#### Scenario: Another unsupported Math function throws

- **WHEN** `filesize(1536, {roundingMethod: "abs"})` is called
- **THEN** a `TypeError` is thrown with message `"Invalid rounding method"`

#### Scenario: Unknown method throws

- **WHEN** `filesize(1536, {roundingMethod: "bogus"})` is called
- **THEN** a `TypeError` is thrown with message `"Invalid rounding method"`

#### Scenario: Supported round method still works

- **WHEN** `filesize(1536, {roundingMethod: "round"})` is called
- **THEN** the result is `"1.54 kB"`

#### Scenario: Supported floor method still works

- **WHEN** `filesize(1536, {roundingMethod: "floor"})` is called
- **THEN** the result is `"1.53 kB"`

#### Scenario: Supported ceil method still works

- **WHEN** `filesize(1536, {roundingMethod: "ceil"})` is called
- **THEN** the result is `"1.54 kB"`

### Requirement: Precision output never uses scientific notation

When the `precision` option is set, the formatted value MUST NOT contain scientific notation (`e` or `E`), including when the exponent is at or above the unit ceiling (exponent 8, e.g. YB/YiB).

#### Scenario: Precision at the exponent ceiling does not leak scientific notation

- **WHEN** `filesize(10n ** 30n, {precision: 3})` is called
- **THEN** the result does not contain `e` or `E`

#### Scenario: Precision with IEC standard at the ceiling does not leak scientific notation

- **WHEN** `filesize(1024n ** 8n * 1000n, {precision: 2, standard: "iec"})` is called
- **THEN** the result does not contain `e` or `E`

#### Scenario: Precision near the ceiling normalizes to a plain decimal

- **WHEN** `filesize(10n ** 27n, {precision: 3})` is called
- **THEN** the result does not contain `e` or `E`

### Requirement: Precision is applied before round with a forced exponent

When a forced `exponent` is set, the system SHALL apply `precision` before `round`, so the significant digits are not lost to rounding. When the integer part of the value exceeds the requested precision, the value SHALL be rounded once to that precision rather than rounded to `round` decimals first.

#### Scenario: Precision with a forced exponent ignores round

- **WHEN** `filesize(1234567, {exponent: 2, precision: 5})` is called
- **THEN** the result is `"1.2346 MB"`

#### Scenario: Precision with a forced exponent and round 0 keeps significant digits

- **WHEN** `filesize(1536, {exponent: 1, precision: 4, round: 0})` is called
- **THEN** the result is `"1.536 kB"`

#### Scenario: Precision with a forced exponent rounds once when the integer part exceeds precision

- **WHEN** `filesize(1234600, {exponent: 1, precision: 3})` is called
- **THEN** the result is `"1230 kB"`

#### Scenario: Precision with a forced exponent keeps significant digits below 1

- **WHEN** `filesize(1234567, {exponent: 3, precision: 3})` is called
- **THEN** the result is `"0.00123 GB"`

#### Scenario: Precision with a forced exponent does not produce NaN for a value too small to show

- **WHEN** `filesize(1, {exponent: 8, precision: 3})` is called
- **THEN** the result is `"0.00 YB"`
