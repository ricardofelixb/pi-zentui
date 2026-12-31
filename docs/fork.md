# Fork inventory

This is `ricardofelixb/pi-zentui`, a fork of [`lmilojevicc/pi-zentui`](https://github.com/lmilojevicc/pi-zentui). Upstream's defaults are kept; every fork change is opt-in. Read this before changing the fork or merging upstream, and update it in the same commit as a fork change.

## Changes

### Footer test with home-relative temporary paths

- **Kind:** upstream candidate, test only. No runtime hooks or settings.
- `test/project-demand-integration.test.ts` checks for the full display path after a Git marker disappears. The expected label follows the existing home directory formatting.

## Quick checks

```bash
npm run lint
npm run fmt:check
npm run typecheck
npx vitest run test/user-message-*.test.ts test/component-colors.test.ts test/config.test.ts test/project-demand-integration.test.ts
```

Run the full `npm run verify` and `npm run pack:check` before a release; CI runs them on PRs.

## Known flaky tests

None recorded yet.
