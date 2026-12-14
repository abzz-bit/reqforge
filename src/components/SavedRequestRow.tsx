import { Star } from "lucide-react";
import type { RequestDoc } from "../types";
import { useWorkspace } from "../state/useWorkspace";
export function SavedRequestRow({
  request: r,
  onOpen,
}: {
  request: RequestDoc;
  onOpen: (id: string) => void;
}) {
  const { data: d, update } = useWorkspace();
  return (
    <div
      className={"saved-row " + (d.activeId === r.id ? "active" : "")}
      key={r.id}
    >
      <button className="request-link" onClick={() => onOpen(r.id)}>
        <span className={"method " + r.method.toLowerCase()}>{r.method}</span>
        <span>{r.name}</span>
      </button>
      <button
        title="Favorite request"
        onClick={() =>
          update((s) => ({
            ...s,
            requests: s.requests.map((x) =>
              x.id === r.id ? { ...x, favorite: !x.favorite } : x,
            ),
          }))
        }
      >
        <Star size={13} fill={r.favorite ? "currentColor" : "none"} />
      </button>
    </div>
  );
}
