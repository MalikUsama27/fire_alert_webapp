import React, { useEffect, useMemo, useRef, useState } from "react"

const DEFAULT_API =
  "https://fire-event-server-mongo.vercel.app/api/fire-events?limit=20"

function formatTs(ts) {
  try {
    return new Date(ts).toLocaleString()
  } catch {
    return ts
  }
}

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n))
}

export default function App() {
  const [apiUrl, setApiUrl] = useState(DEFAULT_API)
  const [apiKey, setApiKey] = useState("")
  const [events, setEvents] = useState([])
  const [status, setStatus] = useState("idle")
  const [err, setErr] = useState("")
  const [pollSec, setPollSec] = useState(3)

  const lastIdRef = useRef(null)
  const audioRef = useRef(null)

  const latest = useMemo(
    () => (events && events.length ? events[0] : null),
    [events]
  )

  async function fetchEvents() {
    setStatus("loading")
    setErr("")
    try {
      const headers = {}
      if (apiKey.trim()) headers["Authorization"] = `Bearer ${apiKey.trim()}`
      const res = await fetch(apiUrl, { headers })
      const data = await res.json()
      if (!res.ok || !data.ok)
        throw new Error(data.error || `HTTP ${res.status}`)

      const list = data.events || []
      setEvents(list)

      const newestId = list[0]?._id
      if (newestId && lastIdRef.current && newestId !== lastIdRef.current) {
        try {
          await audioRef.current?.play()
        } catch {}
      }
      if (newestId) lastIdRef.current = newestId

      setStatus("ok")
    } catch (e) {
      setStatus("error")
      setErr(String(e?.message || e))
    }
  }

  useEffect(() => {
    fetchEvents()
    const t = setInterval(fetchEvents, clamp(Number(pollSec) || 3, 1, 60) * 1000)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiUrl, apiKey, pollSec])

  const isAlert = !!latest
  const statusPill = (() => {
    // if (status === "loading") return { text: "Loading…", bg: "#0ea5e9" }
    if (status === "ok") return { text: "Live", bg: "#22c55e" }
    if (status === "error") return { text: "Error", bg: "#ef4444" }
    return { text: "OK", bg: "#a3a3a3" }
  })()

  return (
    <div style={styles.page}>
      <audio ref={audioRef} preload="auto">
        <source
          src="data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA="
          type="audio/wav"
        />
      </audio>

      {/* Header */}
      <div style={styles.header}>
        <div>
          <div style={styles.title}>🔥 Fire Detection Dashboard</div>
          <div style={styles.subtitle}>
            Realtime events + Cloudinary snapshot preview
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <div
            style={{
              ...styles.pill,
              background: statusPill.bg,
            }}
          >
            {statusPill.text}
          </div>
          <button onClick={fetchEvents} style={styles.btnPrimary}>
            Refresh
          </button>
        </div>
      </div>

      {err ? (
        <div style={styles.errorBox}>
          <b>API Error:</b> {err}
        </div>
      ) : null}

      {/* Controls */}
      {/* <div style={styles.card}>
        <div style={styles.cardTitle}>Settings</div>
        <div style={styles.controls}>
          <label style={styles.field}>
            <div style={styles.label}>API URL</div>
            <input
              value={apiUrl}
              onChange={(e) => setApiUrl(e.target.value)}
              style={styles.input}
            />
          </label>

          <label style={styles.field}>
            <div style={styles.label}>API Key (optional)</div>
            <input
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Bearer token"
              style={styles.input}
            />
          </label>

          <label style={styles.fieldSmall}>
            <div style={styles.label}>Poll (sec)</div>
            <input
              type="number"
              min="1"
              max="60"
              value={pollSec}
              onChange={(e) => setPollSec(e.target.value)}
              style={styles.input}
            />
          </label>
        </div>
      </div> */}

      {/* Main grid */}
      <div style={styles.grid}>
        {/* Latest */}
        <div style={styles.card}>
          <div style={styles.cardHeaderRow}>
            <div style={styles.cardTitle}>Latest Alert</div>
            {isAlert ? (
              <div style={{ ...styles.alertBadge }}>
                🔔 BUZZER ACTIVATED
              </div>
            ) : (
              <div style={{ ...styles.alertBadge, background: "#334155" }}>
                No Alerts
              </div>
            )}
          </div>

          {!latest ? (
            <div style={{ opacity: 0.8 }}>No events yet. Waiting…</div>
          ) : (
            <div style={styles.latestWrap}>
              <div style={styles.previewBox}>
                {latest.snapshot_filename ? (
                  <img
                    src={latest.snapshot_filename}
                    alt="snapshot"
                    style={styles.previewImg}
                  />
                ) : (
                  <div style={{ padding: 12, opacity: 0.75 }}>
                    No snapshot URL
                  </div>
                )}
              </div>

              <div>
                <div style={styles.kv}>
                  <span style={styles.k}>Time</span>
                  <span style={styles.v}>{formatTs(latest.timestamp)}</span>
                </div>
                <div style={styles.kv}>
                  {/* <span style={styles.k}>Score</span>
                  <span style={styles.v}>{latest.score || "-"}</span> */}
                </div>
                <div style={styles.kv}>
                  <span style={styles.k}>Best</span>
                  <span style={styles.v}>
                    {latest.best
                      ? `${latest.best.label} (${Number(
                          latest.best.conf || 0
                        ).toFixed(2)})`
                      : "—"}
                  </span>
                </div>

                <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
                  {latest.snapshot_filename ? (
                    <a
                      href={latest.snapshot_filename}
                      target="_blank"
                      rel="noreferrer"
                      style={styles.btnGhost}
                    >
                      Open Snapshot
                    </a>
                  ) : null}

                  {/* <button
                    onClick={() => {
                      // Try to beep (browser may require interaction)
                      audioRef.current?.play().catch(() => {})
                    }}
                    style={styles.btnSecondary}
                  >
                    Test Beep
                  </button> */}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Recent table */}
        <div style={styles.card}>
          <div style={styles.cardTitle}>Recent Events</div>
          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Time</th>
                  {/* <th style={styles.th}>Score</th> */}
                  <th style={styles.th}>Best</th>
                  <th style={styles.th}>Snapshot</th>
                </tr>
              </thead>
              <tbody>
                {events.map((ev, idx) => {
                  const isNew = idx === 0
                  return (
                    <tr
                      key={ev._id}
                      style={{
                        background: isNew ? "rgba(34,197,94,0.08)" : "transparent",
                      }}
                    >
                      <td style={styles.td}>{formatTs(ev.timestamp)}</td>
                      {/* <td style={styles.td}>{ev.score || "-"}</td> */}
                      <td style={styles.td}>
                        {ev.best
                          ? `${ev.best.label} (${Number(ev.best.conf || 0).toFixed(
                              2
                            )})`
                          : "—"}
                      </td>
                      <td style={styles.td}>
                        {ev.snapshot_filename ? (
                          <a
                            href={ev.snapshot_filename}
                            target="_blank"
                            rel="noreferrer"
                            style={styles.link}
                          >
                            View
                          </a>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div style={styles.footerHint}>
            Tip: Latest row is highlighted. If images don’t load, confirm API is
            storing Cloudinary URL in <code>snapshot_filename</code>.
          </div>
        </div>
      </div>
    </div>
  )
}

const styles = {
  page: {
    fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Arial",
    padding: 16,
    maxWidth: 1200,
    margin: "0 auto",
    color: "#0f172a",
    background:
      "radial-gradient(800px 400px at 20% 10%, rgba(56,189,248,0.18), transparent), radial-gradient(800px 400px at 80% 0%, rgba(34,197,94,0.12), transparent)",
    minHeight: "100vh",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    gap: 12,
    alignItems: "flex-end",
    marginBottom: 14,
  },
  title: { fontSize: 28, fontWeight: 800, letterSpacing: -0.3 },
  subtitle: { opacity: 0.75, marginTop: 4 },
  pill: {
    color: "white",
    fontWeight: 700,
    padding: "6px 10px",
    borderRadius: 999,
    fontSize: 12,
  },
  errorBox: {
    background: "rgba(239,68,68,0.12)",
    border: "1px solid rgba(239,68,68,0.3)",
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  card: {
    background: "rgba(255,255,255,0.85)",
    border: "1px solid rgba(15,23,42,0.08)",
    borderRadius: 16,
    padding: 14,
    boxShadow: "0 10px 30px rgba(2,6,23,0.08)",
    backdropFilter: "blur(8px)",
  },
  cardTitle: { fontWeight: 800, fontSize: 16, marginBottom: 10 },
  cardHeaderRow: {
    display: "flex",
    justifyContent: "space-between",
    gap: 10,
    alignItems: "center",
    marginBottom: 10,
  },
  alertBadge: {
    background: "#ef4444",
    color: "white",
    fontWeight: 900,
    fontSize: 12,
    padding: "7px 10px",
    borderRadius: 999,
    letterSpacing: 0.3,
  },
  controls: {
    display: "flex",
    gap: 12,
    flexWrap: "wrap",
    alignItems: "flex-end",
  },
  field: { flex: "1 1 420px" },
  fieldSmall: { flex: "0 1 160px" },
  label: { fontSize: 12, opacity: 0.7, marginBottom: 6 },
  input: {
    width: "100%",
    padding: 10,
    borderRadius: 12,
    border: "1px solid rgba(15,23,42,0.15)",
    outline: "none",
    background: "white",
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "1fr",
    gap: 12,
    marginTop: 12,
  },
  latestWrap: {
    display: "grid",
    gridTemplateColumns: "minmax(280px, 420px) 1fr",
    gap: 14,
    alignItems: "start",
  },
  previewBox: {
    borderRadius: 16,
    overflow: "hidden",
    border: "1px solid rgba(15,23,42,0.08)",
    background: "#0b1220",
    minHeight: 240,
  },
  previewImg: { width: "100%", height: "100%", objectFit: "cover", display: "block" },
  kv: { display: "flex", justifyContent: "space-between", gap: 10, padding: "6px 0" },
  k: { opacity: 0.7, fontWeight: 600 },
  v: { fontWeight: 800 },
  btnPrimary: {
    padding: "10px 14px",
    borderRadius: 12,
    border: "1px solid rgba(15,23,42,0.15)",
    background: "#0f172a",
    color: "white",
    cursor: "pointer",
    fontWeight: 800,
  },
  btnSecondary: {
    padding: "10px 14px",
    borderRadius: 12,
    border: "1px solid rgba(15,23,42,0.15)",
    background: "white",
    cursor: "pointer",
    fontWeight: 800,
  },
  btnGhost: {
    padding: "10px 14px",
    borderRadius: 12,
    border: "1px solid rgba(15,23,42,0.15)",
    background: "rgba(15,23,42,0.06)",
    cursor: "pointer",
    fontWeight: 800,
    textDecoration: "none",
    color: "#0f172a",
    display: "inline-block",
  },
  tableWrap: {
    width: "100%",
    overflowX: "auto",
    borderRadius: 12,
    border: "1px solid rgba(15,23,42,0.08)",
  },
  table: { width: "100%", borderCollapse: "collapse", minWidth: 700, background: "white" },
  th: {
    textAlign: "left",
    padding: 10,
    fontSize: 12,
    opacity: 0.8,
    borderBottom: "1px solid rgba(15,23,42,0.08)",
    background: "rgba(15,23,42,0.03)",
  },
  td: {
    padding: 10,
    borderBottom: "1px solid rgba(15,23,42,0.06)",
    fontSize: 13,
  },
  link: { color: "#2563eb", fontWeight: 800, textDecoration: "none" },
  footerHint: { marginTop: 10, fontSize: 12, opacity: 0.75 },
}
