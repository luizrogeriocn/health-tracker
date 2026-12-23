import { rememberedId, savePreference } from "./preference";
import { spreadsheetId } from "./link";
import React, { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
const History = React.lazy(() => import("./History"));
import { authorize, configured } from "./auth";
import { readDatabase } from "./sheets";
import { filter, type Database, type Reading } from "./model";
import "./style.css";

function Dashboard({ db }: { db: Database }) {
  const [profile, setProfile] = useState(db.people.keys().next().value ?? "");
  const [body, setBody] = useState(false),
    [all, setAll] = useState(false);
  const [q, search] = useState(""),
    [cat, category] = useState(""),
    [start, from] = useState(""),
    [end, to] = useState("");
  function reset() {
    search("");
    category("");
    from("");
    to("");
  }
  const options = new Set(
    filter(db.readings, profile, body, all).map((r) => r.category),
  );
  const rows = filter(db.readings, profile, body, all, q, cat, start, end);
  const groups = new Map<string, Reading[]>();
  for (const r of rows) {
    if (!groups.has(r.key)) groups.set(r.key, []);
    groups.get(r.key)!.push(r);
  }
  return (
    <>
      <div className="bar">
        <h1>Health overview</h1>
        <select
          aria-label="Profile"
          value={profile}
          onChange={(e) => {
            setProfile(e.target.value);
            reset();
            setAll(false);
          }}
        >
          {[...db.people].map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <nav>
        {["Biomarkers", "Body composition"].map((label, i) => (
          <button
            key={label}
            aria-pressed={body === !!i}
            onClick={() => {
              setBody(!!i);
              reset();
            }}
          >
            {label}
          </button>
        ))}
      </nav>
      {body && <h2>Body composition & bioimpedance</h2>}
      <section>
        <div className="filters">
          <label>
            Search
            <input
              type="search"
              placeholder="Find a measurement"
              value={q}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <label>
            {body ? "Body region" : "Category"}
            <select value={cat} onChange={(e) => category(e.target.value)}>
              <option value="">All</option>
              {[...options].sort().map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            Collected from
            <input
              type="date"
              value={start}
              onChange={(e) => from(e.target.value)}
            />
          </label>
          <label>
            Through
            <input
              type="date"
              value={end}
              onChange={(e) => to(e.target.value)}
            />
          </label>
        </div>
        <div className="bar">
          <label>
            <input
              type="checkbox"
              checked={all}
              onChange={(e) => {
                setAll(e.target.checked);
                category("");
              }}
            />{" "}
            Include unverified results
          </label>
          <button className="link" onClick={reset}>
            Clear filters
          </button>
        </div>
      </section>
      {db.skipped > 0 && (
        <p>{db.skipped} incomplete or unmatched rows skipped.</p>
      )}
      <p>
        {rows.length} results · {groups.size} series
      </p>
      {!rows.length && (
        <section>
          {start && end && start > end
            ? "Choose an end date on or after the start date."
            : "No matching results. Check your filters and verification status."}
        </section>
      )}
      <React.Suspense fallback={<p>Loading charts…</p>}>
        <div className="cards">
          {[...groups].map(([key, list]) => (
            <History key={key} rows={list} />
          ))}
        </div>
      </React.Suspense>
    </>
  );
}
function App() {
  const [saved, setSaved] = useState(rememberedId);
  const [notice, setNotice] = useState("");
  const [db, setDb] = useState<Database>(),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const session = useRef<{ controller: AbortController; timer?: number }>({
    controller: new AbortController(),
  });
  function disconnect() {
    session.current.controller.abort();
    clearTimeout(session.current.timer);
    setDb(undefined);
    setBusy(false);
    setError("");
  }
  async function connect(id: string, remember = false) {
    disconnect();
    setNotice("");
    const controller = new AbortController();
    session.current = { controller };
    setBusy(true);
    try {
      const { token, ttl } = await authorize();
      if (controller.signal.aborted) return;
      session.current.timer = window.setTimeout(() => {
        disconnect();
        setError("Session expired. Reconnect to continue.");
      }, ttl);
      const data = await readDatabase(token, id, controller.signal);
      if (controller.signal.aborted) return;
      if (remember) {
        if (savePreference(id)) setSaved(id);
        else
          setNotice(
            "This browser could not remember the database. Paste the link again next time.",
          );
      }
      setDb(data);
    } catch (e) {
      if (!controller.signal.aborted) {
        disconnect();
        setError(
          e instanceof Error ? e.message : "Unable to connect. Please retry.",
        );
      }
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  return (
    <main>
      <header className="bar">
        <div className="brand">
          <svg width="34" height="34" viewBox="0 0 36 36">
            <rect width="36" height="36" rx="11" fill="#08786a" />
            <path
              d="M4 19h8l4-10 5 18 4-8h7"
              stroke="white"
              strokeWidth="2.5"
              fill="none"
            />
          </svg>{" "}
          Health Tracker
        </div>
        {db ? (
          <button onClick={disconnect}>Disconnect</button>
        ) : (
          <small>Read-only access</small>
        )}
      </header>
      {db ? (
        <>
          {notice && <p role="status">{notice}</p>}
          <Dashboard db={db} />
        </>
      ) : (
        <section className="welcome">
          <small>PERSONAL HEALTH RECORD</small>
          <h1>Your health over time</h1>
          <p>
            Explore laboratory results, reference ranges and body composition
            trends from your Google Sheet.
          </p>
          {configured &&
            (saved ? (
              <>
                <p>This browser remembers your database. Sign in to load it.</p>
                <button disabled={busy} onClick={() => void connect(saved)}>
                  {busy ? "Connecting…" : "Connect with Google"}
                </button>
                <div>
                  <button
                    className="link"
                    disabled={busy}
                    onClick={() => {
                      if (!savePreference())
                        return setError(
                          "Unable to forget the database. Clear site data in your browser settings.",
                        );
                      setSaved(undefined);
                      setError("");
                    }}
                  >
                    Forget database
                  </button>
                </div>
              </>
            ) : (
              <form
                autoComplete="off"
                onSubmit={(event) => {
                  event.preventDefault();
                  const form = new FormData(event.currentTarget);
                  const id = spreadsheetId(String(form.get("sheet")));
                  if (!id) {
                    setError(
                      "Paste a Google Sheets link starting with https://docs.google.com/spreadsheets/",
                    );
                    return;
                  }
                  void connect(id, form.has("remember"));
                }}
              >
                <label>
                  Google Sheets link
                  <input
                    name="sheet"
                    type="url"
                    placeholder="https://docs.google.com/spreadsheets/…"
                    required
                    autoComplete="off"
                    spellCheck={false}
                    disabled={busy}
                  />
                </label>
                <label className="remember">
                  <input type="checkbox" name="remember" disabled={busy} />{" "}
                  Remember this database
                </label>
                <small>
                  On a private device, you can save just the spreadsheet ID in
                  this browser. Disconnect to access the Forget database option.
                </small>
                <button disabled={busy}>
                  {busy ? "Connecting…" : "Open with Google"}
                </button>
              </form>
            ))}
          {!configured && (
            <p>
              Google access is not configured. Follow the setup guide in the
              README.
            </p>
          )}
          {error && <p role="alert">{error}</p>}
          <p>
            <small>
              Your results stay in this tab and clear when you disconnect.
            </small>
          </p>
        </section>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
