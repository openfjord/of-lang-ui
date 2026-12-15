// The keys of undo and redo: Cmd+Z and Shift+Cmd+Z on a Mac, Ctrl+Z and Ctrl+Y or Shift+Ctrl+Z
// elsewhere. A key typed into a field or a text editor is that field's own, so that its own undo
// works there.

export type JournalKey = "undo" | "redo";

export type KeyPress = {
  readonly key: string;
  readonly metaKey: boolean;
  readonly ctrlKey: boolean;
  readonly shiftKey: boolean;
  readonly altKey: boolean;
  /** Whether the key goes to a field or a text editor, such as an input or CodeMirror */
  readonly inField: boolean;
};

/** Tells whether a key press asks the journal to undo or to redo, or neither. */
export function readJournalKey(press: KeyPress, mac: boolean): JournalKey | null {
  if (press.inField || press.altKey) return null;
  const command = mac ? press.metaKey && !press.ctrlKey : press.ctrlKey && !press.metaKey;
  if (!command) return null;
  const key = press.key.toLowerCase();
  if (key === "z") return press.shiftKey ? "redo" : "undo";
  if (key === "y" && !mac && !press.shiftKey) return "redo";
  return null;
}

/** Tells whether an element takes typed text: a field, or an element that can be edited. */
export function isField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  );
}
