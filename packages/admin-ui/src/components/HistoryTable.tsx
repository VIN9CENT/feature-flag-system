interface HistoryTableProps {
  entries: Array<{
    id: string;
    actor: string;
    environment: string;
    timestamp: string;
    change: string;
    before: unknown;
    after: unknown;
  }>;
}

export function HistoryTable({ entries }: HistoryTableProps) {
  return (
    <div
      style={{
        marginTop: "1rem",
        background: "#ffffff",
        border: "1px solid #e2e8f0",
        borderRadius: "16px",
        padding: "1rem",
        boxShadow: "0 10px 30px rgba(15, 23, 42, 0.06)",
      }}
    >
      <h3 style={{ marginTop: 0 }}>History</h3>
      {entries.length === 0 ? (
        <p style={{ color: "#64748b", margin: 0 }}>No history yet.</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ textAlign: "left", color: "#64748b" }}>
              <th style={{ paddingBottom: "0.5rem" }}>Actor</th>
              <th style={{ paddingBottom: "0.5rem" }}>Environment</th>
              <th style={{ paddingBottom: "0.5rem" }}>Change</th>
              <th style={{ paddingBottom: "0.5rem" }}>When</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <tr key={entry.id} style={{ borderTop: "1px solid #e2e8f0" }}>
                <td style={{ padding: "0.6rem 0" }}>{entry.actor}</td>
                <td style={{ padding: "0.6rem 0" }}>{entry.environment}</td>
                <td style={{ padding: "0.6rem 0" }}>{entry.change}</td>
                <td style={{ padding: "0.6rem 0" }}>
                  {new Date(entry.timestamp).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
