import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, "..", "camo-base.css"), "utf8");
const doc = JSON.parse(readFileSync(join(here, "..", "camo.tokens.json"), "utf8")) as {
  tokens: Record<string, { css: string; kind: string; value: string }>;
};

// The sheet block is the `@layer components` block that follows its own comment.
const start = css.indexOf("/* Sheet content inset and automatic height.");
const block = start === -1 ? "" : css.slice(start, css.indexOf("/* Light-sweep capability"));

describe("sheet tokens", () => {
  it("defines the inset and the two maxima as length tokens with the agreed values", () => {
    expect(doc.tokens["sheet.inset"]).toEqual({ css: "--sheet-inset", kind: "length", value: "1.25rem" });
    expect(doc.tokens["sheet.max_height"]).toEqual({ css: "--sheet-max-height", kind: "length", value: "80dvh" });
    expect(doc.tokens["sheet.max_height_tall"]).toEqual({
      css: "--sheet-max-height-tall",
      kind: "length",
      value: "90dvh",
    });
  });

  it("declares them in the @theme static block of the base CSS", () => {
    const theme = /^@theme static \{([^}]*)\}/m.exec(css)![1];
    expect(theme).toMatch(/--sheet-inset:\s*1\.25rem;/);
    expect(theme).toMatch(/--sheet-max-height:\s*80dvh;/);
    expect(theme).toMatch(/--sheet-max-height-tall:\s*90dvh;/);
  });

  it("keeps the tall maximum above the regular one", () => {
    const n = (k: string) => parseFloat(doc.tokens[k].value);
    expect(n("sheet.max_height_tall")).toBeGreaterThan(n("sheet.max_height"));
  });
});

describe("sheet classes", () => {
  it("ships the inset, the auto height and the tall modifier", () => {
    expect(block).toMatch(/\.ds-sheet-inset\s*\{/);
    expect(block).toMatch(/\.ds-sheet-auto,\s*\.ds-sheet-auto-tall\s*\{/);
    expect(block).toMatch(/\.ds-sheet-auto\s*\{\s*max-height:/);
    expect(block).toMatch(/\.ds-sheet-auto-tall\s*\{\s*max-height:/);
  });

  it("sits in @layer components so a caller's utility still wins", () => {
    expect(block).toMatch(/@layer components\s*\{/);
  });

  it("insets both sides by the token", () => {
    expect(block).toMatch(/\.ds-sheet-inset\s*\{\s*padding-inline:\s*var\(--sheet-inset\)/);
  });

  it("takes the height from the content and stops at the token maxima", () => {
    expect(block).toMatch(/\.ds-sheet-auto,\s*\.ds-sheet-auto-tall\s*\{[^}]*height:\s*auto[^}]*min-height:\s*0/);
    expect(block).toMatch(/\.ds-sheet-auto\s*\{\s*max-height:\s*var\(--sheet-max-height\)/);
    expect(block).toMatch(/\.ds-sheet-auto-tall\s*\{\s*max-height:\s*var\(--sheet-max-height-tall\)/);
  });

  it("lets the tall modifier win by coming after the regular rule", () => {
    const regular = block.search(/\.ds-sheet-auto\s*\{\s*max-height/);
    const tall = block.search(/\.ds-sheet-auto-tall\s*\{\s*max-height/);
    expect(regular).toBeGreaterThan(-1);
    expect(tall).toBeGreaterThan(regular);
  });

  it("uses only tokens for its colours and sizes: no hex and no raw length", () => {
    const decls = [...block.matchAll(/^\s+([a-z-]+):\s*([^;]+);/gm)];
    expect(decls.length).toBeGreaterThan(0);
    expect(block).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    for (const [, prop, value] of decls) {
      if (prop === "padding-inline" || prop === "max-height") expect(value, prop).toMatch(/^var\(--sheet-/);
      expect(value, prop).not.toMatch(/\d+(\.\d+)?(px|rem|em|dvh|vh)\b/);
    }
  });
});
