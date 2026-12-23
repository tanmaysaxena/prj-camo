import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, "..", "camo-base.css"), "utf8");
const rule = (selector: string) => css.match(new RegExp(`(?:^|\\n)\\s*${selector}\\s*\\{([^}]*)\\}`))?.[1] ?? "";

describe("sheet and dialog scrims", () => {
  it("declares an 8px scrim blur", () => {
    expect(css).toMatch(/--blur-scrim:\s*8px;/);
  });

  it.each(["\\.scrim-modal", "dialog::backdrop"])("blurs %s by that token", (selector) => {
    expect(rule(selector)).toContain("backdrop-filter: blur(var(--blur-scrim))");
  });
});
