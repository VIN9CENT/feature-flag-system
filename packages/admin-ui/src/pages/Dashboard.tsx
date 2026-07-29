import { useEffect, useState } from "react";
import {
  createFlag,
  getHistory,
  listFlags,
  removeTargeting,
  updateFlagRollout,
  updateFlagState,
  updateTargeting,
} from "../api/flags";
import { FlagEditor } from "../components/FlagEditor";
import { FlagList } from "../components/FlagList";
import { HistoryTable } from "../components/HistoryTable";

export function Dashboard() {
  const [flags, setFlags] = useState<any[]>([]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [keyInput, setKeyInput] = useState("");
  const [descriptionInput, setDescriptionInput] = useState("");

  async function refreshFlags() {
    const response = await listFlags();
    setFlags(response.flags);
    if (!selectedKey && response.flags[0]) {
      setSelectedKey(response.flags[0].key);
    }
  }

  useEffect(() => {
    refreshFlags().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!selectedKey) {
      setHistory([]);
      return;
    }

    getHistory(selectedKey)
      .then((response) => setHistory(response.entries))
      .catch(() => setHistory([]));
  }, [selectedKey]);

  async function createNewFlag() {
    if (!keyInput.trim()) return;
    await createFlag(keyInput, descriptionInput || "New flag");
    setKeyInput("");
    setDescriptionInput("");
    await refreshFlags();
  }

  async function handleStateChange(
    key: string,
    environment: string,
    enabled: boolean,
  ) {
    await updateFlagState(key, environment, enabled);
    await refreshFlags();
  }

  async function handleRolloutChange(
    key: string,
    environment: string,
    rollout: number,
  ) {
    await updateFlagRollout(key, environment, rollout);
    await refreshFlags();
  }

  async function handleAddTarget(
    key: string,
    environment: string,
    userId: string,
  ) {
    await updateTargeting(key, environment, userId);
    await refreshFlags();
  }

  async function handleRemoveTarget(
    key: string,
    environment: string,
    userId: string,
  ) {
    await removeTargeting(key, environment, userId);
    await refreshFlags();
  }

  const selectedFlag = flags.find((flag) => flag.key === selectedKey) ?? null;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(135deg, #f8fafc 0%, #eff6ff 100%)",
        padding: "1.5rem",
      }}
    >
      <div
        style={{
          maxWidth: "1280px",
          margin: "0 auto",
          display: "grid",
          gap: "1rem",
        }}
      >
        <div
          style={{
            background: "#0f172a",
            color: "white",
            borderRadius: "16px",
            padding: "1.25rem 1.5rem",
            boxShadow: "0 12px 30px rgba(15, 23, 42, 0.18)",
          }}
        >
          <h1 style={{ margin: 0, fontSize: "1.4rem" }}>Feature Flag Admin</h1>
          <p style={{ margin: "0.3rem 0 0", color: "#cbd5e1" }}>
            Manage rollout, targeting, and audit history from one place.
          </p>
        </div>

        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "16px",
            padding: "1rem",
            boxShadow: "0 10px 30px rgba(15, 23, 42, 0.06)",
          }}
        >
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <input
              value={keyInput}
              onChange={(event: { target: HTMLInputElement }) =>
                setKeyInput(event.target.value)
              }
              placeholder="flag key"
              style={{
                flex: "1 1 220px",
                padding: "0.7rem",
                borderRadius: "10px",
                border: "1px solid #cbd5e1",
              }}
            />
            <input
              value={descriptionInput}
              onChange={(event: { target: HTMLInputElement }) =>
                setDescriptionInput(event.target.value)
              }
              placeholder="description"
              style={{
                flex: "1 1 260px",
                padding: "0.7rem",
                borderRadius: "10px",
                border: "1px solid #cbd5e1",
              }}
            />
            <button
              type="button"
              onClick={createNewFlag}
              style={{
                padding: "0.7rem 1rem",
                borderRadius: "10px",
                border: "none",
                background: "#2563eb",
                color: "white",
                cursor: "pointer",
              }}
            >
              Create flag
            </button>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(260px, 320px) 1fr",
            gap: "1rem",
          }}
        >
          <FlagList flags={flags} onSelect={setSelectedKey} />
          <div style={{ display: "grid", gap: "1rem" }}>
            <FlagEditor
              flag={selectedFlag}
              onStateChange={handleStateChange}
              onRolloutChange={handleRolloutChange}
              onAddTarget={handleAddTarget}
              onRemoveTarget={handleRemoveTarget}
            />
            <HistoryTable entries={history} />
          </div>
        </div>
      </div>
    </div>
  );
}
