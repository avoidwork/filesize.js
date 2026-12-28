# zero-handling Specification

## Purpose

Defines how `filesize()` handles a zero input, which returns early from the
main path. Covers the value formatting for zero (including `precision` and
`pad`), symbol selection, custom symbol and full-form application, and the
validation that still applies on the zero path.

## Requirements

### Requirement: Zero formats according to precision and pad

The system SHALL format a zero input as follows:

- with `precision > 0`: the value is `(0).toPrecision(precision)`
- with `pad` and `round > 0` (and no precision): the value is `(0).toFixed(round)`
- otherwise: the value is the number `0`

#### Scenario: Zero with precision

- **WHEN** `filesize(0, {precision: 5})` is called
- **THEN** the result is `"0.0000 B"`

#### Scenario: Zero with pad and round

- **WHEN** `filesize(0, {pad: true, round: 2})` is called
- **THEN** the result is `"0.00 B"`

#### Scenario: Zero without options

- **WHEN** `filesize(0)` is called
- **THEN** the result is `"0 B"`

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

### Requirement: Zero path validates precision and output

The system MUST validate the `precision` and `output` options on the zero
path, even though it returns early. Invalid values MUST throw the same
`TypeError`s as the normal path.

#### Scenario: Zero with invalid precision throws

- **WHEN** `filesize(0, {precision: 101})` is called
- **THEN** a `TypeError` is thrown with message `"Invalid precision"`

#### Scenario: Zero with invalid output throws

- **WHEN** `filesize(0, {output: "bogus"})` is called
- **THEN** a `TypeError` is thrown with message `"Invalid output: bogus"`
