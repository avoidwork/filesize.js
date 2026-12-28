# Spec Delta

## MODIFIED Requirements

### Requirement: Zero applies custom symbols and full forms

The system SHALL apply the `symbols` and `fullform`/`fullforms` options to a zero input. With an automatic exponent, the base unit (exponent 0) is used. With a forced `exponent`, the unit of that exponent is used instead. Default full forms for zero are `"bytes"` or `"bits"` depending on the `bits` option.

#### Scenario: Zero with custom symbol

- **WHEN** `filesize(0, {symbols: {B: "bytes!"}})` is called
- **THEN** the result is `"0 bytes!"`

#### Scenario: Zero with default full form

- **WHEN** `filesize(0, {fullform: true})` is called
- **THEN** the result is `"0 bytes"`

#### Scenario: Zero with default full form in bits mode

- **WHEN** `filesize(0, {fullform: true, bits: true})` is called
- **THEN** the result is `"0 bits"`

#### Scenario: Zero with custom full form

- **WHEN** `filesize(0, {fullform: true, fullforms: ["nada"]})` is called
- **THEN** the result is `"0 nada"`

#### Scenario: Zero with a forced exponent uses that unit

- **WHEN** `filesize(0, {exponent: 2})` is called
- **THEN** the result is `"0 MB"`

#### Scenario: Zero with a forced exponent and full form uses that unit

- **WHEN** `filesize(0, {exponent: 2, fullform: true})` is called
- **THEN** the result is `"0 megabytes"`
