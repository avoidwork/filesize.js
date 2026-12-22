# full-form-names Specification

## Purpose

Defines how `filesize()` renders full unit names instead of abbreviations
when the `fullform` option is set. Covers default full-form names per
standard, singular/plural selection, custom `fullforms` overrides, and the
precedence of `fullform` over `symbols`.

## Requirements

### Requirement: Fullform uses full unit names

The system SHALL use full unit names (e.g. `"kilobytes"`, `"kibibytes"`)
instead of abbreviations when `fullform` is `true`. The `fullform` option MUST
win over `symbols`.

#### Scenario: Fullform renders the full name

- **WHEN** `filesize(1024, {fullform: true})` is called
- **THEN** the result is `"1.02 kilobytes"`

#### Scenario: Fullform wins over symbols

- **WHEN** `filesize(1024, {fullform: true, symbols: {kB: "K"}})` is called
- **THEN** the result is `"1.02 kilobytes"` (custom symbol not applied)

### Requirement: Fullform selects singular or plural by value

The system SHALL append `"s"` to the default full-form unit name unless the
absolute value is exactly 1, in which case the singular form is used. A
negative value of exactly 1 (e.g. `-1`) MUST select the singular form.

#### Scenario: Singular form for value of 1

- **WHEN** `filesize(1, {fullform: true})` is called
- **THEN** the result is `"1 byte"`

#### Scenario: Singular form for negative value of -1

- **WHEN** `filesize(-1, {fullform: true})` is called
- **THEN** the result is `"-1 byte"`

#### Scenario: Plural form for other values

- **WHEN** `filesize(1024, {fullform: true})` is called
- **THEN** the result is `"1.02 kilobytes"`

### Requirement: Custom fullforms override the default name

The system SHALL use `fullforms[e]` as the complete unit name when provided
for the resolved exponent. A missing `fullforms[e]` MUST fall back to the
default full-form name for that exponent.

#### Scenario: Custom fullform is used

- **WHEN** `filesize(1024, {fullform: true, fullforms: ["", "kilo"]})` is called
- **THEN** the result is `"1.02 kilo"`

#### Scenario: Missing fullform falls back to default

- **WHEN** `filesize(1024, {fullform: true, fullforms: [""]})` is called
- **THEN** the result is `"1.02 kilobytes"` (falls back to default for exponent 1)