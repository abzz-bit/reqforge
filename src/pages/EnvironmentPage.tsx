import { useState } from "react";
import { useWorkspace } from "../state/useWorkspace";
import { uid } from "../utils/model";
import { PairGrid } from "../components/PairGrid";
export function EnvironmentPage() {
  const { data: d, update } = useWorkspace();
  const [selected, setSelected] = useState(d.environments[0]?.id ?? "");
  const env = d.environments.find((e) => e.id === selected);
  return (
    <div className="page">
      <div className="eyebrow">WORKSPACE VARIABLES</div>
      <h1>Environments</h1>
      <p className="hint">
        Reference variables with <code>{"{{base_url}}"}</code>. Secret values
        stay in memory by default.
      </p>
      <div className="environment-tabs">
        {d.environments.map((e) => (
          <button
            className={e.id === selected ? "selected" : ""}
            key={e.id}
            onClick={() => setSelected(e.id)}
          >
            {e.name}
          </button>
        ))}
        <button
          onClick={() => {
            const name = prompt("Environment name");
            if (name) {
              const id = uid();
              update((s) => ({
                ...s,
                environments: [...s.environments, { id, name, variables: [] }],
              }));
              setSelected(id);
            }
          }}
        >
          + New environment
        </button>
      </div>
      {env && (
        <>
          <div className="section-title">
            <h2>{env.name}</h2>
            <button
              onClick={() => {
                const name = prompt("Rename environment", env.name);
                if (name)
                  update((s) => ({
                    ...s,
                    environments: s.environments.map((e) =>
                      e.id === env.id ? { ...e, name } : e,
                    ),
                  }));
              }}
            >
              Rename
            </button>
            <button
              onClick={() => {
                if (confirm("Delete environment?")) {
                  update((s) => ({
                    ...s,
                    environments: s.environments.filter((e) => e.id !== env.id),
                    environmentId:
                      s.environmentId === env.id ? "" : s.environmentId,
                  }));
                  setSelected("");
                }
              }}
            >
              Delete
            </button>
            <button
              onClick={() => update((s) => ({ ...s, environmentId: env.id }))}
            >
              {d.environmentId === env.id
                ? "Active environment"
                : "Use environment"}
            </button>
          </div>
          <PairGrid
            rows={env.variables}
            secrets
            onChange={(variables) =>
              update((s) => ({
                ...s,
                environments: s.environments.map((e) =>
                  e.id === env.id ? { ...e, variables } : e,
                ),
              }))
            }
          />
        </>
      )}
    </div>
  );
}
