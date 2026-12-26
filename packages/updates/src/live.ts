/**
 * Live updates: the app's engine and screens, swapped while it stays open. A version is a folder holding
 * `dist-desktop/engine.mjs` and `dist/`, under the same paths as inside the installed app. The installed app is the
 * "shell" around it; a version made for another shell needs the installer instead.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { isNewer } from './state.ts';

export interface Live { version: string; shell: string; files: Record<string, string> }
export const ENGINE = 'dist-desktop/engine.mjs';

const pointer = (root: string) => join(root, 'current.json');
export const folder = (root: string, version: string) => join(root, version);

/** The newest fetched version that fits this shell, or null for the one that was installed. */
export function pick(root: string, shell: string, installed: string): string | null {
  try {
    const found = JSON.parse(readFileSync(pointer(root), 'utf8')) as { version: string; shell: string };
    return found.shell === shell && isNewer(found.version, installed) && existsSync(join(folder(root, found.version), ENGINE)) ? found.version : null;
  } catch {
    return null;
  }
}

export function choose(root: string, live: Pick<Live, 'version' | 'shell'>): void {
  writeFileSync(`${pointer(root)}.part`, JSON.stringify({ version: live.version, shell: live.shell }));
  renameSync(`${pointer(root)}.part`, pointer(root));
}

/** Back to the installed version, for one that would not start. */
export const forget = (root: string) => rm(pointer(root), { force: true });

/** Copies a published version beside the others, every file checked, and only then puts it in place. */
export async function stage(feed: string, root: string, live: Live): Promise<void> {
  if (!/^\d+\.\d+\.\d+$/.test(live.version) || !live.files[ENGINE] || !live.files['dist/index.html']) throw new Error('That is not a version of the app.');
  const from = resolve(feed, 'live', live.version);
  const part = `${folder(root, live.version)}.part`;
  await rm(part, { recursive: true, force: true });
  for (const [path, sha512] of Object.entries(live.files)) {
    const source = resolve(from, path), target = resolve(part, path);
    if (!source.startsWith(from + sep) || !target.startsWith(resolve(part) + sep)) throw new Error('The list names a file outside the version.');
    const bytes = await readFile(source);
    if (createHash('sha512').update(bytes).digest('base64') !== sha512) throw new Error(`${path} does not match the list.`);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, bytes);
  }
  await rm(folder(root, live.version), { recursive: true, force: true });
  await rename(part, folder(root, live.version));
  choose(root, live);
}

/** Removes every fetched version but these. */
export async function prune(root: string, keep: string[]): Promise<void> {
  for (const entry of await readdir(root, { withFileTypes: true }).catch(() => [])) {
    if (entry.isDirectory() && !keep.includes(entry.name)) await rm(join(root, entry.name), { recursive: true, force: true }).catch(() => {});
  }
}
