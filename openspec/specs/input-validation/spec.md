# input-validation Specification

## Purpose

Defines how `filesize()` validates and coerces its `arg` input, and how it
rejects invalid option values with typed `TypeError`s. Covers the coercion
rules for numbers, numeric strings, and bigints, the error messages for
invalid input, and the validation of the `roundingMethod`, `precision`, and
`output` options.

## Requirements

### Requirement: Invalid input throws TypeError

The system MUST throw a `TypeError` with the message `"Invalid number"` when
`arg` cannot be coerced to a finite number. This includes `undefined`, `NaN`,
`Infinity`, `-Infinity`, non-numeric strings (e.g. `"abc"`, `"1_000"`,
`"1000n"`), and objects that do not coerce to a number.

#### Scenario: undefined throws

- **WHEN** `filesize(undefined)` is called
- **THEN** a `TypeError` is thrown with message `"Invalid number"`

#### Scenario: NaN throws

- **WHEN** `filesize(NaN)` is called
- **THEN** a `TypeError` is thrown with message `"Invalid number"`

#### Scenario: Infinity throws

- **WHEN** `filesize(Infinity)` is called
- **THEN** a `TypeError` is thrown with message `"Invalid number"`

#### Scenario: Non-numeric string throws

- **WHEN** `filesize("abc")` is called
- **THEN** a `TypeError` is thrown with message `"Invalid number"`

#### Scenario: Numeric separator string throws

- **WHEN** `filesize("1_000")` is called
- **THEN** a `TypeError` is thrown with message `"Invalid number"`

#### Scenario: BigInt-suffixed string throws

- **WHEN** `filesize("1000n")` is called
- **THEN** a `TypeError` is thrown with message `"Invalid number"`

### Requirement: Numeric strings and literal notations are coerced

The system SHALL coerce `arg` via `Number()`. Numeric strings, hex (`"0x1F"`),
binary (`"0b101"`), and octal (`"0o17"`) literals MUST be parsed to their
numeric value and formatted normally.

#### Scenario: Decimal string is parsed

- **WHEN** `filesize("1024")` is called
- **THEN** the result is `"1.02 kB"`

#### Scenario: Hex string is parsed

- **WHEN** `filesize("0x1F")` is called
- **THEN** the result is `"31 B"`

### Requirement: Invalid roundingMethod throws TypeError

The `roundingMethod` option MUST be one of `"round"`, `"floor"`, or `"ceil"`.
Any other value MUST throw a `TypeError` with the message
`"Invalid rounding method"`. This prevents arbitrary `Math` functions (e.g.
`sqrt`, `abs`) from being invoked and producing nonsensical output.

#### Scenario: Unsupported Math function throws

- **WHEN** `filesize(1024, {roundingMethod: "sqrt"})` is called
- **THEN** a `TypeError` is thrown with message `"Invalid rounding method"`

#### Scenario: Unknown method throws

- **WHEN** `filesize(1024, {roundingMethod: "bogus"})` is called
- **THEN** a `TypeError` is thrown with message `"Invalid rounding method"`

### Requirement: Invalid precision throws TypeError

The `precision` option MUST be a number in the range 1–100 when set to a
positive value. Values outside that range MUST throw a `TypeError` with the
message `"Invalid precision"`. Non-integer values are floored before
validation. This validation applies to both the normal path and the zero-value
path.

#### Scenario: Precision above 100 throws

- **WHEN** `filesize(1024, {precision: 101})` is called
- **THEN** a `TypeError` is thrown with message `"Invalid precision"`

#### Scenario: Precision on zero input throws

- **WHEN** `filesize(0, {precision: 101})` is called
- **THEN** a `TypeError` is thrown with message `"Invalid precision"`

#### Scenario: Non-integer precision is floored

- **WHEN** `filesize(1024, {precision: 3.7})` is called
- **THEN** the result is `"1.02 kB"` (precision floored to 3)

### Requirement: Invalid output throws TypeError

The `output` option MUST be one of `"string"`, `"array"`, `"object"`, or
`"exponent"`. Any other value MUST throw a `TypeError` with the message
`"Invalid output: <value>"`. This applies to both the normal path and the
zero-value path.

#### Scenario: Unknown output throws

- **WHEN** `filesize(1024, {output: "bogus"})` is called
- **THEN** a `TypeError` is thrown with message `"Invalid output: bogus"`

#### Scenario: Unknown output on zero input throws

- **WHEN** `filesize(0, {output: "bogus"})` is called
- **THEN** a `TypeError` is thrown with message `"Invalid output: bogus"`