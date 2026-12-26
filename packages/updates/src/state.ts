/** How a newer build reaches a running app, and how the bar at the top says so. See docs/app-updates.md. */

export interface UpdateState {
  /** `downloading`: being fetched or checked. `ready`: can be applied. `done`: applied just now. */
  kind: 'downloading' | 'ready' | 'done' | 'failed';
  version: string;
  /** Applies with the app open. */
  live?: boolean;
  /** How much of a download has arrived. */
  percent?: number;
}

/** The strip's `data-tone`; undefined is the accent. */
export const tone = (state: UpdateState): 'caution' | 'critical' | undefined =>
  state.kind === 'failed' ? 'critical' : state.kind === 'ready' && !state.live ? 'caution' : undefined;

/** The one sentence in the strip. `waits` names what an update is waiting for, such as "the recording stops". */
export function says(app: string, state: UpdateState, waits?: string): string {
  const name = `${app} ${state.version}`;
  if (state.kind === 'downloading') return `Getting ${name}…${state.percent ? ` ${state.percent}%` : ''}`;
  if (state.kind === 'done') return `Updated to ${name}.`;
  if (state.kind === 'failed') return `${name} could not be applied. It will be tried again.`;
  if (waits) return `${name} is ready. You can update once ${waits}.`;
  return state.live ? `${name} is ready. The app stays open while it updates.` : `${name} is ready. This one changes the app itself, so it installs when you close it.`;
}

/** The strip's button, when it has one. */
export const action = (state: UpdateState): string | null =>
  state.kind === 'ready' ? (state.live ? 'Update now' : 'Install and restart') : state.kind === 'done' ? 'Dismiss' : null;

/** Plain `x.y.z` versions only; anything else counts as not newer. */
export function isNewer(found: string, running: string): boolean {
  const parts = (v: string) => (/^\d+\.\d+\.\d+$/.test(v) ? v.split('.').map(Number) : null);
  const [a, b] = [parts(found), parts(running)];
  if (!a || !b) return false;
  const at = a.findIndex((n, i) => n !== b[i]);
  return at >= 0 && a[at]! > b[at]!;
}
