import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, "..", "camo-base.css"), "utf8");
const rule = (selector: string) => css.match(new RegExp(`\\n\\s*${selector.replace(/[.[\]()]/g, "\\$&")}\\s*\\{([^}]*)\\}`))?.[1] ?? "";

describe(".ds-strip", () => {
  it("is tinted with the accent unless a tone says otherwise", () => {
    expect(rule(".ds-strip")).toContain("color-mix(in srgb, var(--color-action-primary) 12%, transparent)");
  });

  it("takes each category's colour from a token, so themes follow", () => {
    expect(rule('.ds-strip[data-tone="caution"]')).toContain("var(--color-info-warning)");
    expect(rule('.ds-strip[data-tone="critical"]')).toContain("var(--color-info-critical)");
    expect(rule('.ds-strip[data-tone="neutral"]')).toContain("var(--color-content-tertiary)");
  });
});
