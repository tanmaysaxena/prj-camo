# App updates

The standard for every desktop app built on Camo. A change to how updates look or behave is made here first, then
taken up by each app.

## Two patterns, by edition

An app ships in two editions, installed apart: `<Product>-local`, the owner's testing copy, and `<Product>`, the public
one. **The local edition needs both patterns. The public edition needs only the hard one**: it fetches a newer installer
itself and installs it on **Install and restart** or when the app closes. Local is tested first.

| | Soft (live) | Hard |
| --- | --- | --- |
| What changed | The engine and the screens | The shell: runtime, desktop layer, bundled tools or content, packaging |
| How it lands | With the app open: the engine is swapped and the window reloads | An installer, when the app closes, or on **Install and restart** |
| Never | Close the app | Interrupt: nothing installs until asked for or closed |

A build knows its **shell id**, a hash of everything a live update cannot replace. A live version carries the id it was
made for and is ignored by any other shell.

## Behaviour
- Quiet: one strip across the top. No pop-up, no window that must be answered.
- Nothing changes until it is asked for, or the app is closed.
- Never lose work: save first, and wait for anything that would be lost (recording, export, import, download). Say what
  it is waiting for.
- A version that will not start gives way to the installed one.
- Every file is checked against its SHA-512 before it is used, and only files inside the version are read.
- The version and **Check for updates** are always reachable.

## The strip
`.ds-strip` from `@prjx/camo-tokens`, with `role="status"`. Colour follows the category; the words say it too.

| Category | `data-tone` | When |
| --- | --- | --- |
| Good news | (none: the accent) | getting, ready to apply with the app open, updated |
| Caution | `caution` | needs a close or a restart |
| Failed | `critical` | could not be fetched or applied |
| Information | `neutral` | anything else |

`@prjx/camo-updates/state` gives the sentence, the tone and the button for each state, so apps do not write their own.
`@prjx/camo-updates/live` fetches, checks and keeps live versions.

## Testing
Steps 1 and 2 are for the local edition; 3 and 4 for both.

On a packaged throwaway copy with a hidden window:
1. Publish a soft version while it runs: the strip appears, **Update now** applies it, the process never exits.
2. Publish one that cannot start: the running version stays, and the next start is clean.
3. Publish a hard version: **Install and restart** reopens on it with the user's work intact.
4. Publish another and close the app: it installs silently and does not reopen.
