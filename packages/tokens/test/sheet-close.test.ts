import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, "..", "camo-base.css"), "utf8");

// The close-pill block is the `@layer components` block that follows its own comment.
const start = css.indexOf("/* Sheet close pill.");
const block = start === -1 ? "" : css.slice(start);

describe("sheet close pill", () => {
  it("ships the pill and its touch-area pseudo-element", () => {
    expect(block).toMatch(/\.ds-sheet-close\s*\{/);
    expect(block).toMatch(/\.ds-sheet-close::before\s*\{/);
  });

  it("sits in @layer components so a caller's utility still wins", () => {
    expect(block).toMatch(/@layer components\s*\{\s*\.ds-sheet-close\s*\{/);
  });

  it("uses the pill radius and the inverted surface and text tokens, never a hex", () => {
    expect(block).toMatch(/border-radius:\s*var\(--radius-pill\)/);
    expect(block).toMatch(/background-color:\s*var\(--color-surface-pill-light\)/);
    expect(block).toMatch(/color:\s*var\(--color-content-primary-inv\)/);
    expect(block).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it("pads the pill 1rem on the left and right and 0.25rem above and below", () => {
    expect(block).toMatch(/\.ds-sheet-close\s*\{[^}]*padding:\s*0\.25rem 1rem;/);
  });

  it("grows the tap target to 44px without taking layout height", () => {
    expect(block).toMatch(/\.ds-sheet-close::before\s*\{[^}]*position:\s*absolute/);
    expect(block).toMatch(/2\.75rem/);
  });
});
