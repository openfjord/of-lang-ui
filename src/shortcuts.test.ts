import { describe, expect, it } from "vitest";

import { type KeyPress, readJournalKey } from "./shortcuts";

const press = (key: string, more: Partial<KeyPress> = {}): KeyPress => ({
  key,
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  inField: false,
  ...more,
});

describe("readJournalKey", () => {
  it("reads Cmd+Z and Shift+Cmd+Z on a Mac", () => {
    expect(readJournalKey(press("z", { metaKey: true }), true)).toBe("undo");
    expect(readJournalKey(press("Z", { metaKey: true, shiftKey: true }), true)).toBe("redo");
    expect(readJournalKey(press("z", { ctrlKey: true }), true)).toBeNull();
  });

  it("reads Ctrl+Z, Ctrl+Y and Shift+Ctrl+Z elsewhere", () => {
    expect(readJournalKey(press("z", { ctrlKey: true }), false)).toBe("undo");
    expect(readJournalKey(press("y", { ctrlKey: true }), false)).toBe("redo");
    expect(readJournalKey(press("Z", { ctrlKey: true, shiftKey: true }), false)).toBe("redo");
    expect(readJournalKey(press("z", { metaKey: true }), false)).toBeNull();
  });

  it("leaves a key typed into a field to the field", () => {
    expect(readJournalKey(press("z", { metaKey: true, inField: true }), true)).toBeNull();
  });

  it("leaves other keys alone", () => {
    expect(readJournalKey(press("z"), true)).toBeNull();
    expect(readJournalKey(press("x", { metaKey: true }), true)).toBeNull();
    expect(readJournalKey(press("z", { metaKey: true, altKey: true }), true)).toBeNull();
  });
});
