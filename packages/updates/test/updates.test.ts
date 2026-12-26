import { createHash } from "node:crypto";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ENGINE, pick, stage } from "../src/live.ts";
import { action, says, tone, type UpdateState } from "../src/state.ts";

const state = (kind: UpdateState["kind"], live?: boolean): UpdateState => ({ kind, version: "2.0.0", live });

describe("the strip", () => {
  it("gives each category its tone and button", () => {
    const all = [state("downloading"), state("ready", true), state("ready"), state("done", true), state("failed")];
    expect(all.map(tone)).toEqual([undefined, undefined, "caution", undefined, "critical"]);
    expect(all.map(action)).toEqual([null, "Update now", "Install and restart", "Dismiss", null]);
  });
  it("says why it is waiting", () => {
    expect(says("App", state("ready", true), "the export is done")).toBe("App 2.0.0 is ready. You can update once the export is done.");
  });
});

describe("a version fetched while the app runs", () => {
  let dir: string;
  beforeEach(async () => { dir = await mkdtemp(join(tmpdir(), "updates-")); });
  afterEach(() => rm(dir, { recursive: true, force: true }));
  const hash = (b: string) => createHash("sha512").update(b).digest("base64");
  async function publish(engine: string, listed = engine) {
    await mkdir(join(dir, "live", "2.0.0", "dist-desktop"), { recursive: true });
    await mkdir(join(dir, "live", "2.0.0", "dist"), { recursive: true });
    await writeFile(join(dir, "live", "2.0.0", ENGINE), engine);
    await writeFile(join(dir, "live", "2.0.0", "dist", "index.html"), "page");
    return { version: "2.0.0", shell: "s", files: { [ENGINE]: hash(listed), "dist/index.html": hash("page") } };
  }

  it("is used only for the shell it was made for", async () => {
    await stage(dir, join(dir, "kept"), await publish("engine"));
    expect([pick(join(dir, "kept"), "s", "1.0.0"), pick(join(dir, "kept"), "other", "1.0.0")]).toEqual(["2.0.0", null]);
  });
  it("is refused when a file does not match or reaches outside", async () => {
    await expect(stage(dir, join(dir, "kept"), await publish("changed", "engine"))).rejects.toThrow();
    const good = await publish("engine");
    await expect(stage(dir, join(dir, "kept"), { ...good, files: { ...good.files, "../../x": "" } })).rejects.toThrow();
    expect(pick(join(dir, "kept"), "s", "1.0.0")).toBeNull();
  });
});
