import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Lawyers } from "../api/client";
import { useToast } from "../auth/AuthContext";
import { Empty, Loading, titleCase, when } from "../components/ui";

export default function Queries() {
  const toast = useToast();
  const nav = useNavigate();
  const [scope, setScope] = useState("open");
  const [queries, setQueries] = useState(null);

  const load = useCallback(async (s) => {
    setQueries(null);
    try {
      const r = await Lawyers.queries(s);
      setQueries(r.queries || []);
    } catch (e) {
      toast.bad(e.message);
      setQueries([]);
    }
  }, [toast]);

  useEffect(() => { load(scope); }, [scope, load]);

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Ask a Lawyer</span>
          <h1>Legal Queries</h1>
          <p>
            Quick questions from clients, approved by the team. Answer one to
            claim it — the client sees your reply in their app.
          </p>
        </div>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        <button
          className={`btn ${scope === "open" ? "btn-primary" : "btn-ghost"}`}
          onClick={() => setScope("open")}
        >
          Open pool
        </button>
        <button
          className={`btn ${scope === "mine" ? "btn-primary" : "btn-ghost"}`}
          onClick={() => setScope("mine")}
        >
          Mine
        </button>
      </div>

      {queries === null ? (
        <Loading rows={3} />
      ) : queries.length === 0 ? (
        <div className="list">
          <Empty mark="§" title={scope === "open" ? "No open queries" : "You haven't answered any yet"}>
            {scope === "open"
              ? "Approved client questions in your area and specialisations show up here to answer."
              : "Queries you answer will appear here so you can follow up."}
          </Empty>
        </div>
      ) : (
        <div className="list">
          {queries.map((q) => (
            <div className="row" key={q._id}>
              <div className="row-top">
                <span className="row-title">
                  {q.subject || titleCase(q.serviceSlug || "Legal query")}
                </span>
                {q.serviceSlug && (
                  <span className="pill pill-wait">{titleCase(q.serviceSlug)}</span>
                )}
              </div>

              <div className="row-meta">
                <span><b>{q.city || "—"}</b>{q.state ? `, ${q.state}` : ""}</span>
                <span>from {q.raisedFrom === "owner" ? "Owner" : "Customer"} app</span>
                <span>{when(q.createdAt)}</span>
              </div>

              <p style={{ fontSize: 13.5, color: "var(--ink)", margin: "10px 0 0", lineHeight: 1.5, maxWidth: "72ch" }}>
                {q.message}
              </p>

              {q.document?.url && (
                <a className="doc" href={q.document.url} target="_blank" rel="noreferrer" style={{ marginTop: 10, maxWidth: 280 }}>
                  <span className="doc-ico">DOC</span>
                  <span>{q.document.name || "Attached document"}</span>
                </a>
              )}

              {/* Existing replies */}
              {q.replies?.length > 0 && (
                <div style={{ marginTop: 12, borderLeft: "2px solid var(--rule)", paddingLeft: 12 }}>
                  {q.replies.map((r, i) => (
                    <div key={i} style={{ marginBottom: 8 }}>
                      <div style={{ fontSize: 11, fontWeight: 600, color: "var(--maroon-deep)", textTransform: "capitalize" }}>
                        {r.from}
                      </div>
                      <div style={{ fontSize: 13, color: "var(--ink)" }}>{r.text}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Answer composer */}
              <div className="row-actions">
                <button className="btn btn-primary" onClick={() => nav(`/queries/${q._id}`)}>
                  {q.status === "answered" || scope === "mine" ? "Open chat" : "Answer & open chat"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
