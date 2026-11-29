import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, "..", "camo-base.css"), "utf8");

// The block is the `@layer components` block that follows its own comment.
const start = css.indexOf("/* Sheet close pill.");
const block = start === -1 ? "" : css.slice(start, css.indexOf("/* Light-sweep capability"));

describe("sheet close pill", () => {
  it("ships .ds-sheet-close in @layer components so a caller's utility still wins", () => {
    expect(block).toMatch(/@layer components\s*\{/);
    expect(block).toMatch(/\.ds-sheet-close\s*\{/);
  });

  it("is compact on screen: 4px above and below the words, 24px at the sides", () => {
    expect(block).toMatch(/\.ds-sheet-close\s*\{[^}]*padding:\s*0\.25rem 1\.5rem/);
  });

  it("is an inverted pill from tokens, never a hex", () => {
    expect(block).toMatch(/border-radius:\s*var\(--radius-pill\)/);
    expect(block).toMatch(/background-color:\s*var\(--color-surface-pill-light\)/);
    expect(block).toMatch(/color:\s*var\(--color-content-primary-inv\)/);
    expect(block).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it("keeps a 44px touch area through an unpainted ::before that takes no layout height", () => {
    expect(block).toMatch(/\.ds-sheet-close\s*\{[^}]*position:\s*relative/);
    expect(block).toMatch(/\.ds-sheet-close::before\s*\{[^}]*content:\s*""[^}]*position:\s*absolute/);
    expect(block).toMatch(/\.ds-sheet-close::before\s*\{[^}]*top:\s*min\(0px, calc\(\(100% - 2\.75rem\) \/ 2\)\)/);
    expect(block).toMatch(/\.ds-sheet-close::before\s*\{[^}]*bottom:\s*min\(0px, calc\(\(100% - 2\.75rem\) \/ 2\)\)/);
    expect(block).not.toMatch(/\.ds-sheet-close::before\s*\{[^}]*background/);
  });
});
