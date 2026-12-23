import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, "..", "camo-base.css"), "utf8");
const rule = (selector: string) => css.match(new RegExp(`\\n\\s*${selector.replace(/[.[\]()]/g, "\\$&")}\\s*\\{([^}]*)\\}`))?.[1] ?? "";

describe(".ds-switch", () => {
  it("is a 52 by 24 track with a 24 by 14 pill thumb", () => {
    expect(rule(".ds-switch")).toMatch(/width: 52px;\s*height: 24px;/);
    expect(rule(".ds-switch::after")).toMatch(/width: 24px;\s*height: 14px;/);
  });

  it("moves the thumb across and darkens it when on", () => {
    expect(rule('.ds-switch[aria-checked="true"]::after')).toContain("translate: 18px");
    expect(rule('.ds-switch[aria-checked="true"]::after')).toContain("--color-toggle-thumb-on");
  });

  it("shows an error in red with a light thumb", () => {
    expect(rule('.ds-switch[aria-invalid="true"]')).toContain("--color-toggle-track-error");
    expect(rule('.ds-switch[aria-invalid="true"]::after')).toContain("var(--color-toggle-thumb)");
  });
});
