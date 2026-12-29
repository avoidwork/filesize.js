# Tasks

## 1. Spec Update

- [ ] 1.1 Verify the two new scenarios in `specs/unit-standards/spec.md` against the
  current implementation by running `filesize(999999, {exponent: "-1"})` and
  `filesize(128, {exponent: "-1", bits: true})` and confirming the outputs match
  the spec (`"1 MB"` and `"1.02 kbit"`).

## 2. Validation

- [ ] 2.1 Run `openspec validate --change spec-string-auto-exponent` and confirm it
  passes with no errors.
- [ ] 2.2 Run `npm test` and confirm the full suite passes (327 tests, 100%
  coverage) — no runtime code changed, so this is a regression guard.
