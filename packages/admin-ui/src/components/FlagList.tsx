interface FlagListProps {
  flags: Array<{
    key: string;
    description: string;
    environments: Record<
      string,
      { enabled: boolean; rollout?: number; targeting: string[] }
    >;
  }>;
  onSelect: (key: string) => void;
}

export function FlagList({ flags, onSelect }: FlagListProps) {
  return (
    <div
      style={{
        background: "#f8fafc",
        border: "1px solid #e2e8f0",
        borderRadius: "12px",
        padding: "1rem",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "0.75rem",
        }}
      >
        <h2 style={{ margin: 0, fontSize: "1rem" }}>Flags</h2>
        <span style={{ color: "#64748b", fontSize: "0.9rem" }}>
          {flags.length}
        </span>
      </div>
      {flags.length === 0 ? (
        <p style={{ margin: 0, color: "#64748b" }}>No flags yet.</p>
      ) : (
        <div style={{ display: "grid", gap: "0.6rem" }}>
          {flags.map((flag) => (
            <button
              key={flag.key}
              type="button"
              onClick={() => onSelect(flag.key)}
              style={{
                textAlign: "left",
                border: "1px solid #dbeafe",
                borderRadius: "10px",
                padding: "0.75rem",
                background: "white",
                cursor: "pointer",
              }}
            >
              <div style={{ fontWeight: 700 }}>{flag.key}</div>
              <div
                style={{
                  color: "#64748b",
                  fontSize: "0.9rem",
                  marginTop: "0.2rem",
                }}
              >
                {flag.description}
              </div>
              <div
                style={{
                  display: "flex",
                  gap: "0.35rem",
                  flexWrap: "wrap",
                  marginTop: "0.5rem",
                }}
              >
                {Object.entries(flag.environments).map(([environment, config]) => (
                  <span
                    key={environment}
                    style={{
                      border: "1px solid #e2e8f0",
                      borderRadius: "999px",
                      color: config.enabled ? "#166534" : "#64748b",
                      background: config.enabled ? "#dcfce7" : "#f1f5f9",
                      padding: "0.15rem 0.45rem",
                      fontSize: "0.75rem",
                    }}
                  >
                    {environment}: {config.enabled ? "on" : "off"}
                  </span>
                ))}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
