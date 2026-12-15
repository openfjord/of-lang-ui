// Undo and redo: two buttons on the bar, and their keys. The server keeps the journal of the app's
// edits (GET /journal); undo and redo answer as an edit does, so useEdit says how they went and
// reads everything again.
import { useEffect } from "react";

import { api, fetchClient } from "./api/client";
import { useEdit } from "./edit";
import { isField, readJournalKey } from "./shortcuts";

const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);

export function UndoRedo() {
  const journal = api.useQuery("get", "/journal");
  const edit = useEdit();
  const undo = journal.data?.undo ?? [];
  const redo = journal.data?.redo ?? [];
  const command = mac ? "⌘" : "Ctrl+";

  const run = (which: "undo" | "redo") => {
    const label = which === "undo" ? undo[0] : redo[0];
    if (label === undefined) return;
    void edit(`${which === "undo" ? "Undo" : "Redo"} ${label}`, () =>
      which === "undo" ? fetchClient.POST("/journal/undo") : fetchClient.POST("/journal/redo"),
    );
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const which = readJournalKey(
        {
          key: e.key,
          metaKey: e.metaKey,
          ctrlKey: e.ctrlKey,
          shiftKey: e.shiftKey,
          altKey: e.altKey,
          inField: isField(e.target),
        },
        mac,
      );
      if (which === null) return;
      e.preventDefault();
      run(which);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <span className="undo-redo">
      <button
        disabled={undo.length === 0}
        title={undo[0] !== undefined ? `Undo ${undo[0]} (${command}Z)` : "Nothing to undo"}
        onClick={() => run("undo")}
      >
        Undo
      </button>
      <button
        disabled={redo.length === 0}
        title={
          redo[0] !== undefined ? `Redo ${redo[0]} (${mac ? "⇧⌘Z" : "Ctrl+Y"})` : "Nothing to redo"
        }
        onClick={() => run("redo")}
      >
        Redo
      </button>
    </span>
  );
}
