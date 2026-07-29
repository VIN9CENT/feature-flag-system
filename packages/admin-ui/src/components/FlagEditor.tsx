interface FlagEditorProps {
  flag: {
    key: string;
    description: string;
    environments: Record<
      string,
      { enabled: boolean; rollout?: number; targeting: string[] }
    >;
  } | null;
  onStateChange: (key: string, environment: string, enabled: boolean) => void;
  onRolloutChange: (key: string, environment: string, rollout: number) => void;
  onAddTarget: (key: string, environment: string, userId: string) => void;
  onRemoveTarget: (key: string, environment: string, userId: string) => void;
}

export function FlagEditor({
  flag,
  onStateChange,
  onRolloutChange,
  onAddTarget,
  onRemoveTarget,
}: FlagEditorProps) {
  if (!flag) {
    return <p>Select a flag to edit it.</p>;
  }

  return (
    <div
      style={{
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: "16px",
        padding: "1rem",
        boxShadow: "0 10px 30px rgba(15, 23, 42, 0.06)",
      }}
    >
      <div style={{ marginBottom: "1rem" }}>
        <h2 style={{ margin: 0, fontSize: "1.2rem" }}>{flag.key}</h2>
        <p style={{ margin: "0.25rem 0 0", color: "#64748b" }}>
          {flag.description}
        </p>
      </div>
      {Object.entries(flag.environments).map(([environment, config]) => (
        <div
          key={environment}
          style={{
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            marginTop: "1rem",
            padding: "0.9rem",
            background: "#f8fafc",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "0.6rem",
            }}
          >
            <h3 style={{ margin: 0, textTransform: "capitalize" }}>
              {environment}
            </h3>
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.45rem",
                fontWeight: 600,
              }}
            >
              <input
                type="checkbox"
                checked={config.enabled}
                onChange={(event: { target: HTMLInputElement }) =>
                  onStateChange(flag.key, environment, event.target.checked)
                }
              />
              Enabled
            </label>
          </div>
          <div style={{ marginBottom: "0.8rem" }}>
            <label
              style={{
                display: "block",
                fontWeight: 600,
                marginBottom: "0.25rem",
              }}
            >
              Rollout {config.rollout ?? 0}%
            </label>
            <input
              type="range"
              min="0"
              max="100"
              value={config.rollout ?? 0}
              onChange={(event: { target: HTMLInputElement }) =>
                onRolloutChange(
                  flag.key,
                  environment,
                  Number(event.target.value),
                )
              }
              style={{ width: "100%" }}
            />
          </div>
          <div>
            <h4 style={{ margin: "0 0 0.35rem" }}>Targeting</h4>
            <div
              style={{ display: "flex", gap: "0.5rem", marginBottom: "0.6rem" }}
            >
              <input
                id={`${flag.key}-${environment}-target`}
                placeholder="user-id"
                style={{ flex: 1, padding: "0.5rem" }}
              />
              <button
                type="button"
                onClick={() => {
                  const input = document.getElementById(
                    `${flag.key}-${environment}-target`,
                  ) as HTMLInputElement | null;
                  if (input?.value) {
                    onAddTarget(flag.key, environment, input.value);
                    input.value = "";
                  }
                }}
                style={{
                  padding: "0.5rem 0.8rem",
                  borderRadius: "8px",
                  border: "1px solid #2563eb",
                  background: "#2563eb",
                  color: "white",
                  cursor: "pointer",
                }}
              >
                Add target
              </button>
            </div>
            <ul style={{ paddingLeft: "1rem", margin: 0, color: "#334155" }}>
              {config.targeting.map((userId) => (
                <li
                  key={userId}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.5rem",
                    padding: "0.2rem 0",
                  }}
                >
                  <span>{userId}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveTarget(flag.key, environment, userId)}
                    style={{
                      border: "1px solid #fecaca",
                      background: "#fff1f2",
                      color: "#be123c",
                      borderRadius: "6px",
                      cursor: "pointer",
                      padding: "0.2rem 0.45rem",
                    }}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ))}
    </div>
  );
}
