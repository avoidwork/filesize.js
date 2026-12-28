# Tasks

## 1. Verify Spec Deltas

- [ ] 1.1 Confirm each scenario in the three delta specs (`zero-handling`, `number-formatting`, `locale-formatting`) matches the live implementation by running the actual `filesize()` calls and checking the outputs
- [ ] 1.2 Run `openspec validate --change sync-specs-for-precision-locale-zero-fixes` and confirm it passes with no errors

## 2. Confirm No Code Change

- [ ] 2.1 Confirm the working tree has no source changes beyond the new `openspec/changes/sync-specs-for-precision-locale-zero-fixes/` directory (this is a documentation-only sync)
