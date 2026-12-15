// The one page of the app: a bar on top, the map, and the side panel. The view, its stylesheet,
// the selected definition or group and the open tab are in the URL, so a link opens the same map.
import { Tabs } from "@base-ui/react/tabs";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearch } from "@tanstack/react-router";

import { api } from "./api/client";
import { useLiveUpdates, useUI } from "./edit";
import { HexView } from "./map/hex-view";
import { MapView } from "./map/map-view";
import {
  AddPanel,
  DefinitionPanel,
  GroupPanel,
  ProblemsPanel,
  usePinning,
  ViewFilePanel,
} from "./panels";
import { UndoRedo } from "./undo";

export type Tab = "selected" | "view" | "stylesheet" | "add" | "problems";

export const TABS: readonly Tab[] = ["selected", "view", "stylesheet", "add", "problems"];

export type AppSearch = {
  /** The view of views/ on the map; without it, default */
  readonly v?: string;
  /** The stylesheet that draws the view, in place of the one the view names */
  readonly s?: string;
  readonly sel?: string;
  /** The package or folder selected on the hexagon map when zoomed out (see map/groups.ts) */
  readonly group?: string;
  readonly tab?: Tab;
  readonly arrows?: "all";
  /** The packages drawn open; every other package is a closed card with its README */
  readonly open?: readonly string[];
};

export function AppPage() {
  const search = useSearch({ from: "/" });
  const navigate = useNavigate({ from: "/" });
  const queryClient = useQueryClient();
  useLiveUpdates(queryClient);
  const { hiddenTags, toggleTag, notice, say, sideOpen, setSideOpen } = useUI();

  const view = search.v ?? "default";
  const pkg = api.useQuery("get", "/package");
  const map = api.useQuery("get", "/maps/{view}", {
    params: { path: { view }, query: search.s !== undefined ? { stylesheet: search.s } : {} },
  });
  const problems = api.useQuery("get", "/problems");
  const version = pkg.data?.version ?? "";
  const files = pkg.data?.views ?? [];
  const views = files.filter((f) => f.is === "View");
  const sheets = files.filter((f) => f.is === "Stylesheet");
  const stylesheet = map.data?.stylesheet ?? "flat";
  const viewExists = views.some((f) => f.name === view);
  const stylesheetExists = sheets.some((f) => f.name === stylesheet);
  const pin = usePinning({
    view,
    viewExists,
    stylesheet,
    stylesheetExists,
    renderer: map.data?.renderer ?? "flat",
    taken: files.map((f) => f.name),
    version,
  });

  // Changes the view; a key set to undefined leaves the URL.
  const go = (next: { [K in keyof AppSearch]?: AppSearch[K] | undefined }) =>
    void navigate({
      search: (prev: AppSearch) =>
        Object.fromEntries(
          Object.entries({ ...prev, ...next }).filter(([, v]) => v !== undefined),
        ) as AppSearch,
    });
  // A definition and a group are never selected together.
  const select = (name: string | undefined) =>
    go({ sel: name, group: undefined, tab: name === undefined ? search.tab : "selected" });
  const selectGroup = (key: string | undefined) =>
    go({ group: key, sel: undefined, tab: key === undefined ? search.tab : "selected" });

  if (pkg.error || map.error) {
    return (
      <main className="page">
        <h1>of-lang ui</h1>
        <p>
          {map.error
            ? `There is no view ${view}${search.s !== undefined ? `, or no stylesheet ${search.s}` : ""}. `
            : "The package could not be read. "}
          <button className="link" onClick={() => go({ v: undefined, s: undefined })}>
            Open the default view
          </button>
        </p>
      </main>
    );
  }
  if (pkg.data === undefined || map.data === undefined) {
    return <main className="page muted">Reading the package…</main>;
  }

  const p = pkg.data;
  const m = map.data;
  const errors = (problems.data?.problems ?? []).filter((x) => x.severity === "error").length;
  const closed = new Set(
    m.packages.map((x) => x.name).filter((name) => !(search.open ?? []).includes(name)),
  );
  const tab: Tab =
    search.tab ?? (search.sel !== undefined || search.group !== undefined ? "selected" : "view");
  const flat = m.renderer === "flat";

  return (
    <div className="app">
      <header className="bar">
        <strong className="mono">{p.name}</strong>
        <span className="muted">{p.packageVersion}</span>
        <UndoRedo />
        <label className="picker" title="What the map shows">
          View{" "}
          <select
            value={view}
            onChange={(e) =>
              go({ v: e.target.value === "default" ? undefined : e.target.value, s: undefined })
            }
          >
            {!viewExists && view !== "default" && <option value={view}>{view}</option>}
            {!views.some((f) => f.name === "default") && (
              <option value="default">everything</option>
            )}
            {views.map((f) => (
              <option key={f.name} value={f.name}>
                {f.title}
              </option>
            ))}
          </select>
        </label>
        <label className="picker" title="How the map looks">
          Stylesheet{" "}
          <select value={stylesheet} onChange={(e) => go({ s: e.target.value })}>
            <optgroup label="of the package">
              {sheets.map((f) => (
                <option key={f.name} value={f.name}>
                  {f.title}
                </option>
              ))}
            </optgroup>
            <optgroup label="of of-lang">
              {p.builtinStylesheets.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
        {m.tags.length > 0 && (
          <span className="tags">
            {m.tags.map((t) => (
              <label key={t.name} className="tag-switch" title={t.description}>
                <input
                  type="checkbox"
                  checked={!hiddenTags.has(t.name)}
                  onChange={() => toggleTag(t.name)}
                />
                {t.name}
              </label>
            ))}
          </span>
        )}
        <label className="tag-switch" title="Draw every arrow, not only the selected box's">
          <input
            type="checkbox"
            checked={search.arrows === "all"}
            onChange={(e) => go({ arrows: e.target.checked ? "all" : undefined })}
          />
          all arrows
        </label>
        <span className="spacer" />
        {notice !== null && (
          <span className={`notice ${notice.kind}`}>
            {notice.text}
            <button className="link" onClick={() => say(null)}>
              ×
            </button>
          </span>
        )}
        <button
          className={errors > 0 ? "badge error" : "badge"}
          onClick={() => {
            setSideOpen(true);
            go({ tab: "problems" });
          }}
        >
          {errors > 0 ? `${errors} problem${errors === 1 ? "" : "s"}` : "no problems"}
        </button>
        <button
          className="side-toggle"
          title={sideOpen ? "Close the side panel" : "Open the side panel"}
          aria-pressed={sideOpen}
          onClick={() => setSideOpen(!sideOpen)}
        >
          {sideOpen ? "Hide panel" : "Show panel"}
        </button>
      </header>
      <main className={sideOpen ? "main" : "main side-closed"}>
        {!flat ? (
          <HexView
            key={m.renderer}
            depth={m.renderer === "2.5d"}
            map={m}
            selected={search.sel}
            hiddenTags={hiddenTags}
            showAllArrows={search.arrows === "all"}
            onSelect={select}
            group={search.group}
            onGroup={selectGroup}
          />
        ) : (
          <MapView
            map={m}
            selected={search.sel}
            hiddenTags={hiddenTags}
            showAllArrows={search.arrows === "all"}
            onSelect={select}
            onPin={(name, at) => void pin(name, at)}
            closed={closed}
            onTogglePackage={(name) => {
              const open = search.open ?? [];
              const next = open.includes(name) ? open.filter((n) => n !== name) : [...open, name];
              go({ open: next.length > 0 ? next : undefined });
            }}
            onOpenPackages={(names) =>
              go({ open: [...new Set([...(search.open ?? []), ...names])] })
            }
          />
        )}
        <aside className="side" hidden={!sideOpen}>
          <Tabs.Root
            value={tab}
            onValueChange={(value) => go({ tab: TABS.find((t) => t === value) })}
          >
            <Tabs.List className="tabs">
              <Tabs.Tab value="selected">Selected</Tabs.Tab>
              <Tabs.Tab value="view">View</Tabs.Tab>
              <Tabs.Tab value="stylesheet">Stylesheet</Tabs.Tab>
              <Tabs.Tab value="add">Add</Tabs.Tab>
              <Tabs.Tab value="problems">Problems{errors > 0 ? ` (${errors})` : ""}</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="selected">
              {search.group !== undefined && !flat ? (
                <GroupPanel
                  key={search.group}
                  groupKey={search.group}
                  map={m}
                  onSelect={select}
                  onGroup={selectGroup}
                />
              ) : search.sel === undefined ? (
                <p className="panel-body muted">
                  Click a box to see its definition and its arrows. Drag a box to pin it in the
                  stylesheet. Drag the background to pan, and scroll to zoom. The View tab chooses
                  what the map shows, and the Stylesheet tab how it looks.
                </p>
              ) : (
                <DefinitionPanel
                  key={search.sel}
                  name={search.sel}
                  version={version}
                  map={m}
                  onSelect={select}
                  onUnpin={(name) => void pin(name, null)}
                />
              )}
            </Tabs.Panel>
            <Tabs.Panel value="view">
              <ViewFilePanel
                is="View"
                exists={viewExists}
                editable
                key={`view:${view}`}
                name={view}
                version={version}
                problems={m.problems ?? []}
                onOpen={(name) => go({ v: name, s: undefined })}
              />
            </Tabs.Panel>
            <Tabs.Panel value="stylesheet">
              <ViewFilePanel
                is="Stylesheet"
                exists={stylesheetExists}
                editable={!p.builtinStylesheets.some((name) => name === stylesheet)}
                key={`sheet:${stylesheet}`}
                name={stylesheet}
                version={version}
                problems={m.problems ?? []}
                onOpen={(name) => go({ s: name })}
              />
            </Tabs.Panel>
            <Tabs.Panel value="add">
              <AddPanel
                version={version}
                files={p.files}
                map={m}
                selected={search.sel}
                onSelect={select}
              />
            </Tabs.Panel>
            <Tabs.Panel value="problems">
              <ProblemsPanel onSelect={select} />
            </Tabs.Panel>
          </Tabs.Root>
        </aside>
      </main>
    </div>
  );
}
