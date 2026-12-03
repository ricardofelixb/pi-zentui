import { stripVTControlCharacters } from "node:util";
import { initTheme, type Theme, UserMessageComponent } from "@earendil-works/pi-coding-agent";
import { type Markdown, visibleWidth } from "@earendil-works/pi-tui";
import { afterEach, describe, expect, it } from "vitest";
import { componentColor } from "../extensions/zentui/component-colors";
import { defaultConfig, mergeConfig, type ZentuiConfig } from "../extensions/zentui/config";
import { renderUserMessageSettingsPreview } from "../extensions/zentui/settings-previews";
import { installUserMessageStyle } from "../extensions/zentui/user-message";
import {
	renderUserMessageStyle,
	userMessageStyleCacheKey,
} from "../extensions/zentui/user-message-styles";

// Fork feature: `filled` user-message style (see docs/fork.md).

const ZONE_START = "\x1b]133;A\x07";
const ZONE_END = "\x1b]133;B\x07";
const ZONE_FINAL = "\x1b]133;C\x07";
const THEME_BG = "\x1b[48;5;236m";

initTheme("dark", false);

const cleanups: Array<() => void> = [];
afterEach(() => {
	for (const cleanup of cleanups.splice(0).reverse()) cleanup();
});

function stubTheme(bg = (_color: string, text: string) => `${THEME_BG}${text}\x1b[49m`): Theme {
	return {
		fg: (_color: string, text: string) => text,
		bg,
		bold: (text: string) => text,
		italic: (text: string) => text,
		underline: (text: string) => text,
		strikethrough: (text: string) => text,
	} as unknown as Theme;
}

function filledConfig(background?: string): ZentuiConfig {
	const config = structuredClone(defaultConfig);
	config.components.userMessages.style = "filled";
	if (background !== undefined) config.components.userMessages.colors = { background };
	return config;
}

function isBlank(row: string): boolean {
	return stripVTControlCharacters(row).trim() === "";
}

function message(text: string): UserMessageComponent {
	return Reflect.construct(UserMessageComponent, [text]) as UserMessageComponent;
}

function nativeBackground(component: UserMessageComponent): (text: string) => string {
	const markdown = component.children[0] as Markdown;
	const style = Reflect.get(markdown, "defaultTextStyle") as { bgColor: (t: string) => string };
	return style.bgColor;
}

describe("filled user-message style", () => {
	it("renders content rows only, each a full-width theme-background row", () => {
		const rows = renderUserMessageStyle({
			text: "Hello",
			width: 12,
			theme: stubTheme(),
			config: filledConfig(),
		});
		expect(rows).toHaveLength(1);
		expect(stripVTControlCharacters(rows[0] ?? "")).toBe(" Hello      ");
		expect(rows[0]?.startsWith(THEME_BG)).toBe(true);
	});

	it("keeps multi-line Markdown without blank padding rows above or below", () => {
		const rows = renderUserMessageStyle({
			text: "# Title\n\n- one\n- two\n\nLast",
			width: 20,
			theme: stubTheme(),
			config: filledConfig(),
		});
		expect(rows.length).toBeGreaterThan(3);
		expect(isBlank(rows[0] ?? "")).toBe(false);
		expect(isBlank(rows.at(-1) ?? "")).toBe(false);
		expect(rows.every((row) => visibleWidth(row) === 20)).toBe(true);
		expect(rows.every((row) => row.includes(THEME_BG))).toBe(true);
	});

	it("uses the background override instead of the theme background", () => {
		for (const background of ["bg:#102030", "#102030"]) {
			const rows = renderUserMessageStyle({
				text: "Hello",
				width: 12,
				theme: stubTheme(),
				config: filledConfig(background),
			});
			expect(rows[0]).toContain("\x1b[48;2;16;32;48m");
			expect(rows[0]).not.toContain(THEME_BG);
		}
	});

	it("resolves a theme-token override to that token's color as a background", () => {
		const theme = stubTheme();
		const fgAnsi: Record<string, string> = {
			accent: "\x1b[38;2;1;2;3m",
			success: "\x1b[38;5;99m",
			muted: "\x1b[90m",
		};
		Reflect.set(theme, "getFgAnsi", (token: string) => fgAnsi[token] ?? "\x1b[39m");
		for (const [background, expected] of [
			["accent", "\x1b[48;2;1;2;3m"],
			["success bold", "\x1b[1;48;5;99m"],
			["muted", "\x1b[100m"],
		]) {
			const rows = renderUserMessageStyle({
				text: "Hello",
				width: 12,
				theme,
				config: filledConfig(background),
			});
			expect(rows[0]).toContain(expected);
			expect(rows[0]).not.toContain(THEME_BG);
		}
	});

	it("treats modifiers in a theme-token override as modifiers, not colors", () => {
		const theme = stubTheme();
		const fgAnsi: Record<string, string> = { accent: "\x1b[38;2;1;2;3m", dim: "\x1b[38;5;8m" };
		Reflect.set(theme, "getFgAnsi", (token: string) => fgAnsi[token] ?? "\x1b[39m");
		const render = (background: string) =>
			renderUserMessageStyle({
				text: "Hello",
				width: 12,
				theme,
				config: filledConfig(background),
			})[0];
		expect(render("dim accent")).toContain("\x1b[2;48;2;1;2;3m");
		expect(render("bold accent")).toContain("\x1b[1;48;2;1;2;3m");
		expect(render("bold accent")).not.toBe(render("accent"));
	});

	it("renders no background for an empty (unstyled) override", () => {
		const rows = renderUserMessageStyle({
			text: "Hello",
			width: 12,
			theme: stubTheme(),
			config: filledConfig(""),
		});
		expect(rows).toEqual([" Hello      "]);
	});

	it("keys the render cache on the background override", () => {
		expect(userMessageStyleCacheKey(filledConfig("bg:red"))).not.toBe(
			userMessageStyleCacheKey(filledConfig("bg:blue")),
		);
		expect(userMessageStyleCacheKey(filledConfig())).not.toBe(
			userMessageStyleCacheKey(filledConfig("bg:red")),
		);
	});

	it("shows the filled block in the settings preview", () => {
		const config = mergeConfig({});
		config.components.userMessages.style = "filled";
		const rows = renderUserMessageSettingsPreview(config, stubTheme(), 40);
		expect(rows.length).toBeGreaterThan(0);
		expect(isBlank(rows[0] ?? "")).toBe(false);
		expect(rows.every((row) => row.includes(THEME_BG))).toBe(true);
	});
});

describe("filled style on Pi's native user message", () => {
	function install(config: ZentuiConfig, theme?: Theme) {
		cleanups.push(
			installUserMessageStyle(
				() => theme,
				() => config,
			),
		);
	}

	it("matches Pi's native block minus its padding rows, with OSC 133 markers kept", () => {
		const text = "First line\n\n- item **bold**\n\nLast line";
		const native = message(text).render(30);
		expect(native[0]?.startsWith(ZONE_START)).toBe(true);
		expect(isBlank(native[0] ?? "")).toBe(true);
		expect(isBlank(native.at(-1) ?? "")).toBe(true);
		const content = native.slice(1, -1);

		const component = message(text);
		const bg = nativeBackground(component);
		install(
			filledConfig(),
			stubTheme((_color, value) => bg(value)),
		);
		const rows = component.render(30);

		expect(rows).toEqual([
			ZONE_START + content[0],
			...content.slice(1, -1),
			ZONE_END + ZONE_FINAL + content.at(-1),
		]);
	});

	it("puts all three markers on a single-row message", () => {
		const component = message("Hello");
		install(filledConfig(), stubTheme());
		const rows = component.render(20);
		expect(rows).toHaveLength(1);
		expect(rows[0]?.startsWith(ZONE_START + ZONE_END + ZONE_FINAL)).toBe(true);
		expect(stripVTControlCharacters(rows[0] ?? "")).toBe(" Hello              ");
	});

	it("renders an empty message as the markers alone", () => {
		const component = message("");
		install(filledConfig(), stubTheme());
		expect(component.render(20)).toEqual([ZONE_START + ZONE_END + ZONE_FINAL]);
	});

	it("follows the native horizontal padding (Pi outputPad)", () => {
		const component = message("Hello");
		component.setOutputPad(0);
		install(filledConfig(), stubTheme());
		expect(stripVTControlCharacters(component.render(10)[0] ?? "")).toBe("Hello     ");
	});
});

describe("filled style config", () => {
	it("accepts the filled style and the background color key", () => {
		const config = mergeConfig({
			components: { userMessages: { style: "filled", colors: { background: "bg:#102030" } } },
		});
		expect(config.components.userMessages.style).toBe("filled");
		expect(config.components.userMessages.colors).toEqual({ background: "bg:#102030" });
	});

	it("keeps the upstream default style", () => {
		expect(mergeConfig({}).components.userMessages.style).toBe("framed");
	});

	it("gives background no historical shared fallback", () => {
		const config = mergeConfig({ colors: { editorBorder: "red", editorAccent: "blue" } });
		expect(componentColor(config, "userMessages", "background")).toBeUndefined();
	});
});
