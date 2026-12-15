// The side panel: the selected definition or group, the view and its stylesheet, adding definitions, and the problems
// of the package.
import { yaml } from "@codemirror/lang-yaml";
import CodeMirror from "@uiw/react-codemirror";
import { useEffect, useState } from "react";

import { api, fetchClient } from "./api/client";
import type { components } from "./api/schema.gen";
import { useEdit, useUI, type Problem } from "./edit";
import { describeGroup, groupTitleOf } from "./map/groups";
import type { MapData } from "./map/layout";

type Schemas = components["schemas"];
type ViewFile = Schemas["ViewFile"];

function usePrefersDark(): boolean {
  const query = "(prefers-color-scheme: dark)";
  const [dark, setDark] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setDark(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return dark;
}

function YamlEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const dark = usePrefersDark();
  return (
    <CodeMirror
      className="editor"
      value={value}
      onChange={onChange}
      extensions={[yaml()]}
      theme={dark ? "dark" : "light"}
      basicSetup={{ foldGutter: false }}
    />
  );
}

export function ProblemList({
  problems,
  onSelect,
}: {
  problems: readonly Problem[];
  onSelect?: (name: string) => void;
}) {
  if (problems.length === 0) return <p className="muted">No problems.</p>;
  return (
    <ul className="problems">
      {problems.map((p, i) => (
        <li key={i} className={p.severity}>
          <span className="where mono">
            {p.file ?? ""}
            {p.line !== undefined ? `:${p.line}` : ""}
            {p.rule !== undefined ? ` (${p.rule})` : ""}
          </span>
          {p.definition !== undefined && onSelect ? (
            <button className="link" onClick={() => onSelect(p.definition ?? "")}>
              {p.definition}
            </button>
          ) : null}
          <span>{p.message}</span>
        </li>
      ))}
    </ul>
  );
}

// ---- the selected definition

type DefinitionProps = {
  readonly name: string;
  readonly version: string;
  readonly map: MapData;
  readonly onSelect: (name: string | undefined) => void;
  readonly onUnpin: (name: string) => void;
};

export function DefinitionPanel({ name, version, map, onSelect, onUnpin }: DefinitionProps) {
  const query = api.useQuery("get", "/definitions/{name}", { params: { path: { name } } });
  const edit = useEdit();
  // A draft counts only while the file still holds the text it started from.
  const [draft, setDraft] = useState<{ base: string; text: string } | null>(null);
  const [newName, setNewName] = useState("");
  const box = map.boxes.find((b) => b.name === name);
  const arrow = map.arrows.find((a) => a.name === name);

  if (query.isPending) return <p className="muted">Reading {name}…</p>;
  if (query.error) return <p className="muted">{name} is not a definition the package can read.</p>;
  const d = query.data;
  const text = draft !== null && draft.base === d.text ? draft.text : null;
  const setText = (t: string | null) => setDraft(t === null ? null : { base: d.text, text: t });
  const dirty = text !== null && text !== d.text;

  const save = () =>
    edit(`Save ${name}`, () =>
      fetchClient.PUT("/definitions/{name}", {
        params: { path: { name } },
        body: { baseVersion: version, text: text ?? d.text },
      }),
    );
  const remove = async () => {
    if (!window.confirm(`Remove ${name} from ${d.file}?`)) return;
    const ok = await edit(`Remove ${name}`, () =>
      fetchClient.DELETE("/definitions/{name}", {
        params: { path: { name }, query: { baseVersion: version } },
      }),
    );
    if (ok) onSelect(undefined);
  };
  const rename = async () => {
    const ok = await edit(`Rename ${name} to ${newName}`, () =>
      fetchClient.POST("/edits", {
        body: { baseVersion: version, operations: [{ op: "rename", name, newName }] },
      }),
    );
    if (ok) onSelect(newName);
  };

  const refs = (title: string, list: readonly Schemas["Reference"][]) =>
    list.length === 0 ? null : (
      <section>
        <h3>{title}</h3>
        <ul className="refs">
          {list.map((r) => (
            <li key={r.package + r.name}>
              <button className="link mono" onClick={() => onSelect(r.name)}>
                {r.name}
              </button>
              {r.says !== undefined && <span className="muted"> {r.says}</span>}
            </li>
          ))}
        </ul>
      </section>
    );

  return (
    <div className="panel-body">
      <header className="def-head">
        <h2 className="mono">{d.name}</h2>
        <span className="chip">{d.sort}</span>
        {d.readOnly && <span className="chip">from {d.package}</span>}
      </header>
      <p className="muted mono small">
        {d.file}
        {d.line !== undefined ? `:${d.line}` : ""}
      </p>
      {d.definition !== undefined && <p>{d.definition}</p>}
      {arrow !== undefined && (
        <p className="muted">
          <button className="link mono" onClick={() => onSelect(arrow.from)}>
            {arrow.from}
          </button>{" "}
          →{" "}
          <button className="link mono" onClick={() => onSelect(arrow.to)}>
            {arrow.to}
          </button>
        </p>
      )}
      {d.tags !== undefined && d.tags.length > 0 && (
        <p>
          {d.tags.map((t) => (
            <span key={t} className="chip tag">
              {t}
            </span>
          ))}
        </p>
      )}
      {box?.anchor !== undefined && (
        <p className="pinned-note">
          📌 Pinned in this view{" "}
          <button className="small-button" onClick={() => onUnpin(name)}>
            Unpin
          </button>
        </p>
      )}
      {d.problems !== undefined && d.problems.length > 0 && (
        <section>
          <h3>Problems</h3>
          <ProblemList problems={d.problems} />
        </section>
      )}
      <section>
        <h3>YAML</h3>
        {d.readOnly ? (
          <pre className="code mono">{d.text}</pre>
        ) : (
          <>
            <YamlEditor value={text ?? d.text} onChange={setText} />
            <div className="actions">
              <button className="primary" disabled={!dirty} onClick={() => void save()}>
                Save
              </button>
              <button disabled={!dirty} onClick={() => setText(null)}>
                Revert
              </button>
              <span className="spacer" />
              <button className="danger" onClick={() => void remove()}>
                Remove
              </button>
            </div>
          </>
        )}
      </section>
      {!d.readOnly && (
        <section>
          <h3>Rename</h3>
          <p className="muted small">
            Renames it in every file of the package: definitions, examples, tests, the manifest,
            the views and the stylesheets.
          </p>
          <div className="actions">
            <input
              className="mono"
              value={newName}
              placeholder="new name"
              onChange={(e) => setNewName(e.target.value)}
            />
            <button disabled={newName === "" || newName === name} onClick={() => void rename()}>
              Rename
            </button>
          </div>
        </section>
      )}
      {refs("Rules that name it", d.namedBy.rules)}
      {refs("Kinds that name it", d.namedBy.kinds)}
      {refs("Links that name it", d.namedBy.links)}
      {refs("Docs", d.namedBy.docs)}
    </div>
  );
}

// ---- views and stylesheets

/** What a file of views/ is: a view, which chooses what the map shows, or a stylesheet, which says how it looks. */
export type ViewFileSort = Schemas["ViewFileSort"];

const NEW_FILE: Record<ViewFileSort, (title: string) => string> = {
  View: (title) => `is: View
title: ${title}
# stylesheet: printed
# show:
#   - { tag: privacy }
# hide:
#   - { file: defs/names.of.yaml }
# anchors:
#   Table: { rightOf: Service }
`,
  Stylesheet: (title) => `is: Stylesheet
title: ${title}
extends: flat
# style:
#   - select: { kind: Service }
#     color: "light-dark(#cfe3ff, #24425f)"
#     emphasis: strong
# anchors:
#   Service: { x: 0, y: 0 }
`,
};

type ViewFileProps = {
  readonly is: ViewFileSort;
  readonly name: string;
  readonly version: string;
  /** The problems of the map; the panel shows those of its own file */
  readonly problems: readonly Problem[];
  /** Whether views/<name>.yaml exists: the default view and the stylesheets of the tool have none */
  readonly exists: boolean;
  /** Whether the file can be made: a stylesheet of the tool cannot */
  readonly editable: boolean;
  readonly onOpen: (name: string | undefined) => void;
};

/** Edits one file of views/ as YAML, lists its problems, and makes a new one. */
export function ViewFilePanel({
  is,
  name,
  version,
  problems,
  exists: listed,
  editable,
  onOpen,
}: ViewFileProps) {
  const query = api.useQuery(
    "get",
    "/views/{name}",
    { params: { path: { name } } },
    { retry: false, enabled: listed },
  );
  const edit = useEdit();
  const [draft, setDraft] = useState<{ base: string; text: string } | null>(null);
  const [newName, setNewName] = useState("");
  const word = is === "View" ? "view" : "stylesheet";
  const file = `views/${name}.yaml`;

  const exists = query.data !== undefined;
  const base = query.data?.text ?? NEW_FILE[is](name === "default" ? "Default" : name);
  const text = draft !== null && draft.base === base ? draft.text : null;
  const setText = (t: string | null) => setDraft(t === null ? null : { base, text: t });
  const dirty = text !== null && text !== base;
  const own = problems.filter((p) => p.file === file);

  const save = () =>
    edit(`Save ${file}`, () =>
      fetchClient.PUT("/views/{name}", {
        params: { path: { name } },
        body: { baseVersion: version, text: text ?? base },
      }),
    );
  const remove = async () => {
    if (!window.confirm(`Remove ${file}?`)) return;
    const ok = await edit(`Remove ${file}`, () =>
      fetchClient.DELETE("/views/{name}", {
        params: { path: { name }, query: { baseVersion: version } },
      }),
    );
    if (ok) onOpen(undefined);
  };
  const create = async () => {
    const ok = await edit(`Make views/${newName}.yaml`, () =>
      fetchClient.PUT("/views/{name}", {
        params: { path: { name: newName } },
        body: { baseVersion: version, text: NEW_FILE[is](newName) },
      }),
    );
    if (ok) {
      onOpen(newName);
      setNewName("");
    }
  };

  return (
    <div className="panel-body">
      <header className="def-head">
        <h2 className="mono">{editable ? file : name}</h2>
        {editable && !exists && !query.isPending && <span className="chip">not made yet</span>}
      </header>
      {!editable ? (
        <p className="muted small">
          {name} comes with of-lang and has no file. Pinning a box makes a stylesheet of the view
          that extends it.
        </p>
      ) : (
        <>
          {!exists && name === "default" && (
            <p className="muted small">
              The package has no views/default.yaml, so this view shows everything. Saving makes the
              file.
            </p>
          )}
          <section>
            <h3>Problems</h3>
            <ProblemList problems={own} />
          </section>
          <section>
            <h3>YAML</h3>
            <YamlEditor value={text ?? base} onChange={setText} />
            <div className="actions">
              <button className="primary" disabled={!dirty && exists} onClick={() => void save()}>
                Save
              </button>
              <button disabled={!dirty} onClick={() => setText(null)}>
                Revert
              </button>
              <span className="spacer" />
              {exists && (
                <button className="danger" onClick={() => void remove()}>
                  Remove
                </button>
              )}
            </div>
            <p className="muted small">
              {is === "View"
                ? "A view chooses what the map shows: show, hide, order, groups, and anchors next to a box. It names its stylesheet."
                : "A stylesheet says how a view looks: extends flat, hex or 2.5d, style, css, and anchors with positions and gaps, which override the view's."}
            </p>
          </section>
        </>
      )}
      <section>
        <h3>New {word}</h3>
        <div className="actions">
          <input
            className="mono"
            value={newName}
            placeholder={is === "View" ? "name, such as privacy" : "name, such as printed"}
            onChange={(e) => setNewName(e.target.value.toLowerCase())}
          />
          <button disabled={!/^[a-z][a-z0-9-]*$/.test(newName)} onClick={() => void create()}>
            Make
          </button>
        </div>
      </section>
    </div>
  );
}

type PinningProps = {
  /** The view on the map, and whether views/<view>.yaml exists */
  readonly view: string;
  readonly viewExists: boolean;
  /** The stylesheet that draws the map, whether it is a file of views/, and what it extends */
  readonly stylesheet: string;
  readonly stylesheetExists: boolean;
  readonly renderer: Schemas["Renderer"];
  /** The names of the files of views/, so a new stylesheet does not take one */
  readonly taken: readonly string[];
  readonly version: string;
};

/**
 * Writes anchors: pin a box at a position in the stylesheet, or unpin it. A position is a
 * stylesheet's to give, so a view drawn with a stylesheet of the tool first gets a stylesheet of
 * its own, which extends that one, and names it.
 */
export function usePinning({
  view,
  viewExists,
  stylesheet,
  stylesheetExists,
  renderer,
  taken,
  version,
}: PinningProps) {
  const edit = useEdit();
  const sheet = api.useQuery(
    "get",
    "/views/{name}",
    { params: { path: { name: stylesheet } } },
    { retry: false, enabled: stylesheetExists },
  );
  const viewFile = api.useQuery(
    "get",
    "/views/{name}",
    { params: { path: { name: view } } },
    { retry: false, enabled: viewExists },
  );
  const put = (name: string, file: ViewFile, baseVersion: string) =>
    fetchClient.PUT("/views/{name}", {
      params: { path: { name } },
      body: { baseVersion, file },
    });
  const withAnchor = (file: ViewFile, name: string, anchor: Schemas["Anchor"] | null): ViewFile => {
    const anchors = { ...(file.anchors ?? {}) };
    if (anchor === null) delete anchors[name];
    else anchors[name] = anchor;
    const next: ViewFile = { ...file, anchors };
    if (Object.keys(anchors).length === 0) delete next.anchors;
    return next;
  };

  return (name: string, anchor: Schemas["Anchor"] | null) => {
    const own: ViewFile = sheet.data?.file ?? {};
    const inView = viewFile.data?.file?.anchors?.[name] !== undefined;
    if (anchor === null) {
      // Unpin from the stylesheet when it places the box, or else from the view.
      if (own.anchors?.[name] === undefined && inView && viewFile.data !== undefined) {
        const file = viewFile.data.file;
        return edit(`Unpin ${name}`, () => put(view, withAnchor(file, name, null), version));
      }
      return edit(`Unpin ${name}`, () => put(stylesheet, withAnchor(own, name, null), version));
    }
    if (stylesheetExists) {
      return edit(`Pin ${name}`, () => put(stylesheet, withAnchor(own, name, anchor), version));
    }
    const made = makeName(`${view}-${renderer === "2.5d" ? "board" : renderer}`, taken);
    const fresh: ViewFile = withAnchor(
      { is: "Stylesheet", title: `${view} on ${renderer}`, extends: renderer },
      name,
      anchor,
    );
    const named: ViewFile = { ...(viewFile.data?.file ?? { is: "View" }), stylesheet: made };
    return edit(`Pin ${name} in a new stylesheet, views/${made}.yaml`, async () => {
      const first = await put(made, fresh, version);
      if (first.error !== undefined) return first;
      return put(view, named, first.data.version);
    });
  };
}

/** Returns a name for a new file of views/ that no file has yet. */
function makeName(want: string, taken: readonly string[]): string {
  if (!taken.includes(want)) return want;
  for (let i = 2; ; i++) {
    if (!taken.includes(`${want}-${i}`)) return `${want}-${i}`;
  }
}

// ---- adding definitions

type AddProps = {
  readonly version: string;
  readonly files: readonly string[];
  readonly map: MapData;
  readonly selected: string | undefined;
  readonly onSelect: (name: string) => void;
};

export function AddPanel({ version, files, map, selected, onSelect }: AddProps) {
  const edit = useEdit();
  const kinds = map.boxes.filter((b) => b.sort === "kind").map((b) => b.name);
  const types = map.boxes.filter((b) => b.sort === "valueType").map((b) => b.name);
  const selectedBox = map.boxes.find((b) => b.name === selected);
  const ownSelected =
    selectedBox !== undefined && map.packages.some((p) => p.own && p.name === selectedBox.package);
  const [kind, setKind] = useState({
    name: "",
    file: files[0] ?? "defs/new.of.yaml",
    extends: "",
    definition: "",
  });
  const [link, setLink] = useState({
    name: "",
    from: "",
    to: "",
    reads: "{from} … {to}",
    definition: "",
  });
  const [field, setField] = useState({ field: "", type: "string" });
  const [count, setCount] = useState({ link: "", count: "exactly 1" });

  const addKind = async () => {
    const ok = await edit(`Add ${kind.name}`, () =>
      fetchClient.POST("/edits", {
        body: {
          baseVersion: version,
          operations: [
            {
              op: "addKind",
              name: kind.name,
              file: kind.file,
              definition: kind.definition,
              ...(kind.extends !== "" ? { extends: kind.extends } : {}),
            },
          ],
        },
      }),
    );
    if (ok) {
      onSelect(kind.name);
      setKind({ ...kind, name: "", definition: "" });
    }
  };
  const addLink = async () => {
    const ok = await edit(`Add ${link.name}`, () =>
      fetchClient.POST("/edits", {
        body: { baseVersion: version, operations: [{ op: "addLink", ...link }] },
      }),
    );
    if (ok) onSelect(link.name);
  };
  const setFieldOp = () =>
    edit(`Set ${selected ?? ""}.${field.field}`, () =>
      fetchClient.POST("/edits", {
        body: {
          baseVersion: version,
          operations: [
            { op: "setField", kind: selected ?? "", field: field.field, type: field.type },
          ],
        },
      }),
    );
  const setCountOp = () =>
    edit(`Set the count of ${count.link}`, () =>
      fetchClient.POST("/edits", {
        body: {
          baseVersion: version,
          operations: [
            {
              op: "setLinkCount",
              kind: selected ?? "",
              link: count.link,
              ...(count.count !== "" ? { count: count.count } : {}),
            },
          ],
        },
      }),
    );

  return (
    <div className="panel-body form">
      <section>
        <h3>A kind</h3>
        <label>
          Name{" "}
          <input
            className="mono"
            value={kind.name}
            onChange={(e) => setKind({ ...kind, name: e.target.value })}
          />
        </label>
        <label>
          File{" "}
          <input
            className="mono"
            list="defs-files"
            value={kind.file}
            onChange={(e) => setKind({ ...kind, file: e.target.value })}
          />
        </label>
        <label>
          Extends{" "}
          <select
            value={kind.extends}
            onChange={(e) => setKind({ ...kind, extends: e.target.value })}
          >
            <option value="">nothing</option>
            {kinds.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          Definition{" "}
          <textarea
            value={kind.definition}
            onChange={(e) => setKind({ ...kind, definition: e.target.value })}
          />
        </label>
        <button
          className="primary"
          disabled={kind.name === "" || kind.definition === ""}
          onClick={() => void addKind()}
        >
          Add the kind
        </button>
      </section>
      <section>
        <h3>A link</h3>
        <label>
          Name{" "}
          <input
            className="mono"
            value={link.name}
            onChange={(e) => setLink({ ...link, name: e.target.value })}
          />
        </label>
        <label>
          From{" "}
          <select value={link.from} onChange={(e) => setLink({ ...link, from: e.target.value })}>
            <option value="">…</option>
            {kinds.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          To{" "}
          <select value={link.to} onChange={(e) => setLink({ ...link, to: e.target.value })}>
            <option value="">…</option>
            {kinds.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          Reads{" "}
          <input
            className="mono"
            value={link.reads}
            onChange={(e) => setLink({ ...link, reads: e.target.value })}
          />
        </label>
        <label>
          Definition{" "}
          <textarea
            value={link.definition}
            onChange={(e) => setLink({ ...link, definition: e.target.value })}
          />
        </label>
        <button
          className="primary"
          disabled={
            link.name === "" || link.from === "" || link.to === "" || link.definition === ""
          }
          onClick={() => void addLink()}
        >
          Add the link
        </button>
      </section>
      {ownSelected && selectedBox.sort === "kind" && (
        <>
          <section>
            <h3>A field of {selected}</h3>
            <label>
              Field{" "}
              <input
                className="mono"
                value={field.field}
                onChange={(e) => setField({ ...field, field: e.target.value })}
              />
            </label>
            <label>
              Type{" "}
              <input
                className="mono"
                list="field-types"
                value={field.type}
                onChange={(e) => setField({ ...field, type: e.target.value })}
              />
            </label>
            <button disabled={field.field === ""} onClick={() => void setFieldOp()}>
              Set the field
            </button>
          </section>
          <section>
            <h3>How many links {selected} has</h3>
            <label>
              Link{" "}
              <select
                value={count.link}
                onChange={(e) => setCount({ ...count, link: e.target.value })}
              >
                <option value="">…</option>
                {map.arrows
                  .filter((a) => a.from === selected || a.to === selected)
                  .map((a) => (
                    <option key={a.name}>{a.name}</option>
                  ))}
              </select>
            </label>
            <label>
              Count{" "}
              <input
                className="mono"
                value={count.count}
                placeholder="empty removes it"
                onChange={(e) => setCount({ ...count, count: e.target.value })}
              />
            </label>
            <button disabled={count.link === ""} onClick={() => void setCountOp()}>
              Set the count
            </button>
          </section>
        </>
      )}
      <datalist id="defs-files">
        {files.map((f) => (
          <option key={f} value={f} />
        ))}
      </datalist>
      <datalist id="field-types">
        {["string", "integer", "number", "boolean", ...types].map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>
    </div>
  );
}

export function ProblemsPanel({ onSelect }: { onSelect: (name: string) => void }) {
  const query = api.useQuery("get", "/problems");
  const last = useUI((s) => s.lastProblems);
  if (query.isPending) return <p className="muted">Checking the package…</p>;
  if (query.error) return <p className="muted">The check failed.</p>;
  return (
    <div className="panel-body">
      <p className="muted small">
        What <span className="mono">of-lang check</span> finds now.
      </p>
      <ProblemList problems={query.data.problems ?? last ?? []} onSelect={onSelect} />
    </div>
  );
}

type GroupProps = {
  readonly groupKey: string;
  readonly map: MapData;
  readonly onSelect: (name: string | undefined) => void;
  readonly onGroup: (key: string | undefined) => void;
};

/**
 * A package or top-level entry selected on the hexagon map: its files and their definitions,
 * and the groups it links to and that link to it, with the number of links each stands for.
 */
export function GroupPanel({ groupKey, map, onSelect, onGroup }: GroupProps) {
  const g = describeGroup(map, groupKey);
  if (g === undefined) return <p className="panel-body muted">{groupKey} is not on the map.</p>;
  const count = g.files.reduce((s, f) => s + f.definitions.length, 0);
  const links = (title: string, list: typeof g.outgoing) =>
    list.length === 0 ? null : (
      <section>
        <h3>{title}</h3>
        <ul className="refs">
          {list.map((l) => (
            <li key={l.key}>
              <button className="link mono" onClick={() => onGroup(l.key)}>
                {groupTitleOf(l.key)}
              </button>
              <span className="muted">
                {" "}
                {l.links} link{l.links === 1 ? "" : "s"}
              </span>
            </li>
          ))}
        </ul>
      </section>
    );
  return (
    <div className="panel-body">
      <header className="def-head">
        <h2 className="mono">{g.title}</h2>
        <span className="chip">{g.kind}</span>
      </header>
      <p className="muted small">
        {g.files.length} file{g.files.length === 1 ? "" : "s"}, {count} definition
        {count === 1 ? "" : "s"}
      </p>
      {links("Links to", g.outgoing)}
      {links("Linked from", g.incoming)}
      <section>
        <h3>Files</h3>
        {g.files.map((f) => (
          <div key={f.name}>
            <p className="mono small">{f.name}</p>
            <ul className="refs">
              {f.definitions.map((d) => (
                <li key={d}>
                  <button className="link mono" onClick={() => onSelect(d)}>
                    {d}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}
