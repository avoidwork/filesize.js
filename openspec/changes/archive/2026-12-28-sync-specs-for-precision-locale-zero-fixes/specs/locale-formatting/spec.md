# Spec Delta

## ADDED Requirements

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
