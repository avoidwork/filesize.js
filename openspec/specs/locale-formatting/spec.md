# locale-formatting Specification

## Purpose

Defines how `filesize()` formats the numeric value using the `locale`,
`localeOptions`, `separator`, and `pad` options. Covers locale selection
(system vs. explicit), custom decimal separators, zero-padding of decimals,
the precedence between `locale` and `separator`, and the preservation of
negative-zero sign and precision strings.

## Requirements

### Requirement: Locale formats the value

The system SHALL format the value with `Intl.NumberFormat` when `locale` is
set. `locale: true` uses the system locale; a string locale uses that locale.
The `locale` option MUST win over `separator`.

#### Scenario: Explicit locale formats the value

- **WHEN** `filesize(1024, {locale: "de-DE"})` is called
- **THEN** the result is `"1,02 kB"`

#### Scenario: System locale formats the value

- **WHEN** `filesize(1024, {locale: true})` is called
- **THEN** the result is a locale-formatted string (e.g. `"1.02 kB"`)

### Requirement: Custom separator replaces the decimal point

The system SHALL replace the decimal point with the `separator` string when
`separator` is set and no locale is active.

#### Scenario: Separator replaces the decimal point

- **WHEN** `filesize(1024, {separator: ","})` is called
- **THEN** the result is `"1,02 kB"`

### Requirement: Pad zero-fills decimals to round

The system SHALL pad the fractional part with trailing zeros to `round`
decimal places when `pad` is `true` and `round > 0`. Padding uses the custom
`separator` when set, otherwise the decimal point.

#### Scenario: Pad zero-fills to round

- **WHEN** `filesize(1234.5, {pad: true, round: 2})` is called
- **THEN** the result is `"1.23 kB"`

### Requirement: Locale and pad together emit fixed fraction digits

When `pad` and a locale are both set, the system SHALL let the locale
formatter emit the fixed number of fraction digits (via
`minimumFractionDigits`/`maximumFractionDigits`) rather than applying manual
string padding, so locale-inserted grouping separators are preserved.

#### Scenario: Locale with pad keeps grouping separators

- **WHEN** `filesize(1234567, {locale: "de-DE", pad: true, round: 2})` is called
- **THEN** the result is `"1,23 MB"` (grouping preserved, not dropped)

### Requirement: Negative zero preserves its sign

The system SHALL preserve the sign of a negative value that rounds to zero
(e.g. `-0.4`), emitting `"-0"` (or `"-0.00"` with padding) rather than
dropping the sign.

#### Scenario: Negative value rounding to zero keeps the sign

- **WHEN** `filesize(-0.4)` is called
- **THEN** the result is `"-0 B"`

#### Scenario: Negative value rounding to zero with pad keeps the sign

- **WHEN** `filesize(-0.4, {pad: true, round: 2})` is called
- **THEN** the result is `"-0.00 B"`

### Requirement: Scientific notation is expanded to plain decimal

The system SHALL expand scientific notation to a full decimal representation
before applying the separator, so pathological values (e.g. `Number.MAX_VALUE`)
and precision-path strings do not leak `e`/`E` notation into the output.

#### Scenario: Very large value does not leak scientific notation

- **WHEN** `filesize(Number.MAX_VALUE)` is called
- **THEN** the result does not contain `e` or `E`

### Requirement: Locale formatter keeps the fraction digits requested by round or precision

When a locale is set and the `round` or `precision` option requests more than the locale formatter's default 3 fraction digits, the system SHALL raise the formatter's fraction-digit limit so the requested decimals are preserved. A `localeOptions` value that sets a lower `maximumFractionDigits` SHALL still take precedence.

#### Scenario: Locale keeps the decimals that round asks for

- **WHEN** `filesize(1234567, {round: 4, locale: "en-US"})` is called
- **THEN** the result is `"1.2346 MB"`

#### Scenario: Locale keeps the significant digits that precision asks for

- **WHEN** `filesize(1234567, {precision: 6, locale: "de-DE"})` is called
- **THEN** the result is `"1,23457 MB"`

#### Scenario: Locale keeps the default decimals of a style or notation in localeOptions

- **WHEN** `filesize(1234567, {round: 4, locale: "en-US", localeOptions: {notation: "compact"}})` is called
- **THEN** the result is `"1.2 MB"`

#### Scenario: LocaleOptions can limit the decimals

- **WHEN** `filesize(1234567, {round: 4, locale: "en-US", localeOptions: {maximumFractionDigits: 1}})` is called
- **THEN** the result is `"1.2 MB"`
