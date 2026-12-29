const MAC_KEYS: Record<string, string> = { Mod: '⌘', Shift: '⇧', Alt: '⌥' };

/** Read from the platform, as the editor's own keymap does, so both always agree on "Mod". */
export const isMac = () =>
  typeof navigator !== 'undefined' && /Mac|iP(hone|[oa]d)/.test(navigator.platform);

/** "Mod+Shift+L" the way this computer's keyboard names it. */
export const keysLabel = (keys: string, mac = isMac()) =>
  mac
    ? keys
        .split('+')
        .map((part) => MAC_KEYS[part] ?? part)
        .join('')
    : keys.replace('Mod', 'Ctrl');

/** The same for `aria-keyshortcuts`. */
export const ariaKeys = (keys: string, mac = isMac()) =>
  keys.replace('Mod', mac ? 'Meta' : 'Control');

/** Keys whose letter is not typed by a keyboard set to another script, such as Bengali. */
const CODES: Record<string, string> = {
  Backslash: '\\',
  BracketLeft: '[',
  BracketRight: ']',
  Comma: ',',
  Period: '.',
  Slash: '/',
};

export interface KeyPress {
  key: string;
  code: string;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
}

/** The key by its letter, also on a keyboard of another script. */
function keyOf(event: KeyPress) {
  if (/^Key[A-Z]$/.test(event.code) && !/^[!-~]$/.test(event.key))
    return event.code.slice(3).toLowerCase();
  if (/^Digit\d$/.test(event.code)) return event.code.slice(5);
  return CODES[event.code] ?? event.key.toLowerCase();
}

/** Whether a key press is the shortcut "Mod+Shift+F". */
export function matchesShortcut(event: KeyPress, shortcut: string, mac = isMac()): boolean {
  const parts = shortcut.split('+');
  const key = parts.pop()?.toLowerCase() ?? '';
  const wants = new Set(parts);
  const mod = mac ? event.metaKey : event.ctrlKey;
  return (
    mod === wants.has('Mod') &&
    event.shiftKey === wants.has('Shift') &&
    event.altKey === wants.has('Alt') &&
    keyOf(event) === key
  );
}

/** "Mod+Shift+L" as ProseMirror writes it. */
export const toKeymap = (shortcut: string) => {
  const parts = shortcut.split('+');
  const key = parts.pop() ?? '';
  return [...parts, key.length === 1 ? key.toLowerCase() : key].join('-');
};
