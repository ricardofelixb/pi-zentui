# Fork inventory

This is `ricardofelixb/pi-zentui`, a fork of [`lmilojevicc/pi-zentui`](https://github.com/lmilojevicc/pi-zentui). Upstream's defaults are kept; every fork change is opt-in. Read this before changing the fork or merging upstream, and update it in the same commit as a fork change.

## Changes

### `filled` User-messages style and `userMessages.colors.background`

- **Kind:** useful to anyone; **upstream candidate** (built in upstream's conventions, opt-in, default style stays `framed`).
- **What:** `components.userMessages.style: "filled"` renders Pi's native full-width background block (with Pi's `outputPad` horizontal padding) but without the blank rows above and below the text. OSC 133 A/B/C prompt markers are added by the existing `withPromptZoneMarkers` path. New color key `components.userMessages.colors.background` (style string; a bare color means `bg:`; empty = no background); unset uses Pi's theme `userMessageBg`. No historical shared fallback.
- **Fork test:** `test/fork-user-message-filled.test.ts`.
- **Upstream files touched** (feature code, not hooks, because user-message styles have no extension point):
  - `extensions/zentui/config.ts` — `UserMessageStyle` union, `resolveUserMessagesSelection`, `knownComponentStyleIds.userMessages`. No `styles.filled` entry (it has no options), so upstream's canonical-defaults test is unchanged.
  - `extensions/zentui/component-colors.ts` — `background` in `componentColorKeys.userMessages`; excluded from the legacy shared-color fallback.
  - `extensions/zentui/style.ts` — `renderBackgroundStyle()` (terminal colors as `bg:`, Pi theme tokens via the token's foreground color).
  - `extensions/zentui/user-message-styles.ts` — `renderFilled`, `filledBackground`, cache key, and an optional padding/background layout for `renderMarkdown`. The helper keeps upstream's read-only render rows.
  - `extensions/zentui/user-message.ts` — one line passing the native Markdown `paddingX` (Pi `outputPad`) into the style input.
  - `extensions/zentui/settings-command.ts` — `Filled` label in the style menu (the preview and Color overrides menu pick it up automatically).
  - `docs/configuration.md`, `README.md` — style list and color-owner table.
  - `test/component-colors.test.ts` — upstream's "resolves every role before its historical global role" test hard-codes which keys have no shared fallback; `userMessages.background` is added to that list (two conditions). Upstream would need the same edit.

### Footer test with home-relative temporary paths

- **Kind:** upstream candidate, test only. No runtime hooks or settings.
- `test/project-demand-integration.test.ts` checks for the full display path after a Git marker disappears. The expected label follows the existing home directory formatting.

## Quick checks

```bash
npm run lint
npm run fmt:check
npm run typecheck
npx vitest run test/fork-*.test.ts test/user-message-*.test.ts test/component-colors.test.ts test/config.test.ts test/project-demand-integration.test.ts
```

Run the full `npm run verify` and `npm run pack:check` before a release; CI runs them on PRs.

## Known flaky tests

None recorded yet.
