# Spec Delta

## ADDED Requirements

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
