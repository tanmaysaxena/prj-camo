import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, "..", "camo-base.css"), "utf8");
const block = css.slice(css.indexOf("/* Toggle buttons:"));
const chosen = block.match(/\.ds-toggle\[aria-pressed="true"\],\s*\.ds-toggle\[aria-selected="true"\]\s*\{([^}]*)\}/)?.[1] ?? "";

describe("toggle button", () => {
  it("marks the chosen one with an outline and text in the primary content color", () => {
    expect(chosen).toContain("border-color: var(--color-content-primary)");
    expect(chosen).toMatch(/(^|\s)color: var\(--color-content-primary\)/);
  });

  it("gives the chosen one no fill and no accent color", () => {
    expect(chosen).not.toMatch(/background|action/);
  });

  it("sits in @layer components so a caller's utility still wins", () => {
    expect(block).toMatch(/@layer components\s*\{\s*\.ds-toggle\s*\{/);
  });
});
