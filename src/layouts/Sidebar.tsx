import {
  Braces,
  ChevronLeft,
  ChevronRight,
  FolderPlus,
  History,
  Plus,
  Search,
  Settings,
  Star,
  Upload,
  Zap,
} from "lucide-react";
import { useWorkspace } from "../state/useWorkspace";
import { uid } from "../utils/model";
import type { RequestDoc } from "../types";
import { download } from "../utils/json";
import { exportWorkspace } from "../storage/workspace";
import { SavedRequestRow } from "../components/SavedRequestRow";
type Props = {
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
  search: string;
  setSearch: (v: string) => void;
  page: string;
  setPage: (v: string) => void;
  create: () => void;
  open: (id: string) => void;
  onImport: () => void;
};
export function Sidebar({
  collapsed,
  setCollapsed,
  search,
  setSearch,
  page,
  setPage,
  create,
  open,
  onImport,
}: Props) {
  const { data: d, update } = useWorkspace();
  const requestRow = (r: RequestDoc) => (
    <SavedRequestRow key={r.id} request={r} onOpen={open} />
  );
  const matches = (r: RequestDoc) =>
    (r.name + " " + r.url).toLowerCase().includes(search.toLowerCase());
  const folder = (
    collectionId: string,
    parentId = "",
    depth = 0,
  ): React.ReactNode =>
    depth > 20
      ? null
      : d.collections
          .find((c) => c.id === collectionId)
          ?.folders.filter((f) => f.parentId === parentId)
          .map((f) => (
            <details className="folder" key={f.id} open>
              <summary>
                {f.name}
                <button
                  title="Add nested folder"
                  onClick={(e) => {
                    e.preventDefault();
                    const name = prompt("Folder name");
                    if (name)
                      update((s) => ({
                        ...s,
                        collections: s.collections.map((c) =>
                          c.id === collectionId
                            ? {
                                ...c,
                                folders: [
                                  ...c.folders,
                                  { id: uid(), name, parentId: f.id },
                                ],
                              }
                            : c,
                        ),
                      }));
                  }}
                >
                  +
                </button>
                <button
                  title="Rename folder"
                  onClick={(e) => {
                    e.preventDefault();
                    const name = prompt("Rename folder", f.name);
                    if (name)
                      update((s) => ({
                        ...s,
                        collections: s.collections.map((c) =>
                          c.id === collectionId
                            ? {
                                ...c,
                                folders: c.folders.map((x) =>
                                  x.id === f.id ? { ...x, name } : x,
                                ),
                              }
                            : c,
                        ),
                      }));
                  }}
                >
                  ✎
                </button>
                <button
                  title="Delete folder"
                  onClick={(e) => {
                    e.preventDefault();
                    if (
                      confirm(
                        "Delete folder and move its children to the parent?",
                      )
                    )
                      update((s) => ({
                        ...s,
                        collections: s.collections.map((c) =>
                          c.id === collectionId
                            ? {
                                ...c,
                                folders: c.folders
                                  .filter((x) => x.id !== f.id)
                                  .map((x) =>
                                    x.parentId === f.id
                                      ? { ...x, parentId }
                                      : x,
                                  ),
                              }
                            : c,
                        ),
                        requests: s.requests.map((r) =>
                          r.folderId === f.id
                            ? { ...r, folderId: parentId }
                            : r,
                        ),
                      }));
                  }}
                >
                  ×
                </button>
              </summary>
              {d.requests
                .filter(
                  (r) =>
                    r.collectionId === collectionId &&
                    r.folderId === f.id &&
                    matches(r),
                )
                .map(requestRow)}
              {folder(collectionId, f.id, depth + 1)}
            </details>
          ));
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="logo">
          <Zap size={20} />
        </span>
        {!collapsed && (
          <>
            <strong>ReqForge</strong>
            <span className="version">1.0</span>
          </>
        )}
        <button title="Toggle sidebar" onClick={() => setCollapsed(!collapsed)}>
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>
      {!collapsed && (
        <>
          <div className="sidebar-top">
            <button className="new-request" onClick={() => create()}>
              <Plus size={16} />
              New request<kbd>+</kbd>
            </button>
            <div className="search">
              <Search size={14} />
              <input
                placeholder="Search workspace"
                aria-label="Search workspace"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <nav>
            {[
              ["workspace", "Workspace"],
              ["history", "History"],
              ["favorites", "Favorites"],
              ["environments", "Environments"],
              ["json", "JSON tools"],
            ].map(([p, label]) => (
              <button
                key={p}
                className={page === p ? "nav-active" : ""}
                onClick={() => setPage(p)}
              >
                {p === "history" ? (
                  <History size={15} />
                ) : p === "favorites" ? (
                  <Star size={15} />
                ) : (
                  <Braces size={15} />
                )}
                {label}
                {p === "history" && (
                  <span className="badge">{d.history.length}</span>
                )}
              </button>
            ))}
          </nav>
          <div className="sidebar-heading">
            COLLECTIONS
            <button
              title="Create collection"
              onClick={() => {
                const name = prompt("Collection name");
                if (name)
                  update((s) => ({
                    ...s,
                    collections: [
                      ...s.collections,
                      { id: uid(), name, folders: [] },
                    ],
                  }));
              }}
            >
              <FolderPlus size={15} />
            </button>
          </div>
          <div className="collections">
            {d.collections.map((c) => (
              <details open key={c.id}>
                <summary>
                  <span>▱ {c.name}</span>
                  <button
                    title="Add folder"
                    onClick={(e) => {
                      e.preventDefault();
                      const name = prompt("Folder name");
                      if (name)
                        update((s) => ({
                          ...s,
                          collections: s.collections.map((x) =>
                            x.id === c.id
                              ? {
                                  ...x,
                                  folders: [
                                    ...x.folders,
                                    { id: uid(), name, parentId: "" },
                                  ],
                                }
                              : x,
                          ),
                        }));
                    }}
                  >
                    +
                  </button>
                  <button
                    title="Export collection"
                    onClick={(e) => {
                      e.preventDefault();
                      download(
                        "reqforge-collection.json",
                        exportWorkspace({
                          ...d,
                          requests: d.requests.filter(
                            (r) => r.collectionId === c.id,
                          ),
                          collections: [c],
                          environments: [],
                          history: [],
                          tabs: [],
                          activeId: "",
                        }),
                      );
                    }}
                  >
                    ↓
                  </button>
                  <button
                    title="Rename collection"
                    onClick={(e) => {
                      e.preventDefault();
                      const name = prompt("Rename collection", c.name);
                      if (name)
                        update((s) => ({
                          ...s,
                          collections: s.collections.map((x) =>
                            x.id === c.id ? { ...x, name } : x,
                          ),
                        }));
                    }}
                  >
                    ✎
                  </button>
                  <button
                    title="Delete collection"
                    onClick={(e) => {
                      e.preventDefault();
                      if (
                        confirm(
                          "Delete collection? Requests will be moved to Drafts.",
                        )
                      )
                        update((s) => ({
                          ...s,
                          collections: s.collections.filter(
                            (x) => x.id !== c.id,
                          ),
                          requests: s.requests.map((r) =>
                            r.collectionId === c.id
                              ? { ...r, collectionId: "", folderId: "" }
                              : r,
                          ),
                        }));
                    }}
                  >
                    ×
                  </button>
                </summary>
                {d.requests
                  .filter(
                    (r) => r.collectionId === c.id && !r.folderId && matches(r),
                  )
                  .map(requestRow)}
                {folder(c.id)}
              </details>
            ))}
            <div className="sidebar-heading">DRAFTS</div>
            {d.requests
              .filter((r) => !r.collectionId && matches(r))
              .map(requestRow)}
          </div>
          <div className="sidebar-footer">
            <button onClick={() => onImport()}>
              <Upload size={15} />
              Import collection
            </button>
            <button onClick={() => setPage("settings")}>
              <Settings size={15} />
              Settings
            </button>
            <span>
              <i /> Local workspace · no account
            </span>
          </div>
        </>
      )}
    </aside>
  );
}
