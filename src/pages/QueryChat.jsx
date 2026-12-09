import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Lawyers } from "../api/client";
import { useToast } from "../auth/AuthContext";
import { Loading, titleCase, when, rupees } from "../components/ui";

export default function QueryChat() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const [q, setQ] = useState(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [extra, setExtra] = useState({ linkedCase: null, services: [], commissionPercent: 20, quoteLimits: { min: 100, max: 500000 } });
  const [quoting, setQuoting] = useState(false);
  const endRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const r = await Lawyers.query(id);
      setQ(r.query);
      setExtra({
        linkedCase: r.linkedCase || null,
        services: r.services || [],
        commissionPercent: r.commissionPercent ?? 20,
        quoteLimits: r.quoteLimits || { min: 100, max: 500000 },
      });
    } catch (e) {
      setError(e.message);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  // Light polling so the lawyer sees client replies without refreshing.
  useEffect(() => {
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [q?.replies?.length]);

  const send = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      const r = await Lawyers.answerQuery(id, body);
      setText("");
      if (r.masked) {
        toast.bad("Contact details are hidden in chat. Keep everything on LexNLand.");
      }
      await load();
    } catch (e) {
      toast.bad(e.message);
    } finally {
      setSending(false);
    }
  };

  const report = async () => {
    const reason = window.prompt("Report this conversation to support. What's the issue?");
    if (reason === null) return;
    try {
      await Lawyers.reportQuery(id, reason);
      toast.good("Reported to support. They'll review this chat.");
    } catch (e) {
      toast.bad(e.message);
    }
  };

  if (error) {
    return (
      <div className="page-head">
        <div>
          <h1>Chat</h1>
          <p>{error}</p>
          <button className="btn btn-ghost" onClick={() => nav("/queries")}>← Back to queries</button>
        </div>
      </div>
    );
  }

  if (!q) return <Loading rows={4} />;

  const frozen = q.isFrozen;
  const claimed = !!q.lawyer;

  return (
    <div className="chat-wrap">
      {/* Header */}
      <div className="chat-head">
        <button className="btn btn-ghost btn-sm" onClick={() => nav("/queries")}>←</button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="row-title" style={{ marginBottom: 2 }}>
            {q.subject || titleCase(q.serviceSlug || "Legal query")}
          </div>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>
            {q.city || "—"}{q.state ? `, ${q.state}` : ""} · from {q.raisedFrom === "owner" ? "Owner" : "Customer"} app
          </div>
        </div>
        {(claimed || q.status === "open") && !frozen && !["held", "released"].includes(extra.linkedCase?.paymentStatus) && (
          <button className="btn btn-primary btn-sm" onClick={() => setQuoting(true)}>
            {extra.linkedCase?.quote?.amount ? "Revise price" : "Set your price"}
          </button>
        )}
        <button className="btn btn-ghost btn-sm" title="Report to support" onClick={report}>⚑</button>
      </div>

      {extra.linkedCase && (
        <div className="quote-strip">
          {["held", "released"].includes(extra.linkedCase.paymentStatus) ? (
            <>✅ Client paid {rupees(extra.linkedCase.quote?.amount)} · case {extra.linkedCase.caseId}</>
          ) : extra.linkedCase.status === "quote_sent" ? (
            <>Price sent: <b>{rupees(extra.linkedCase.quote?.amount)}</b> · {extra.linkedCase.quote?.days} days · waiting for the client to pay</>
          ) : extra.linkedCase.status === "lawyer_assigned" ? (
            <>The client asked for a revised price</>
          ) : (
            <>Paid work {extra.linkedCase.caseId}: {titleCase(extra.linkedCase.status)}</>
          )}
          <button className="btn btn-ghost btn-sm" onClick={() => nav(`/cases/${extra.linkedCase._id}`)}>Open case →</button>
        </div>
      )}

      {quoting && (
        <QuoteDialog
          q={q}
          extra={extra}
          onClose={() => setQuoting(false)}
          onSubmit={async (form) => {
            const r = await Lawyers.quoteQuery(id, form);
            setQuoting(false);
            toast.show(r.masked ? "Price sent. Contact details in your note were hidden." : "Price sent to the client.");
            load();
          }}
        />
      )}

      {/* Oversight note — always visible, matches the client side */}
      <div className="chat-monitor">
        🔒 Monitored by LexNLand for safety · contact details are hidden · keep chat on-platform
      </div>

      {/* Thread */}
      <div className="chat-body">
        {/* The client's original question anchors the thread */}
        <div className="msg msg-them">
          <div className="msg-who">Client · {when(q.createdAt)}</div>
          <div>{q.message}</div>
          {q.document?.url && (
            <a className="doc" href={q.document.url} target="_blank" rel="noreferrer" style={{ marginTop: 8 }}>
              <span className="doc-ico">DOC</span>
              <span>{q.document.name || "Attached document"}</span>
            </a>
          )}
        </div>

        {(q.replies || []).map((m, i) => {
          const mine = m.from === "lawyer";
          const admin = m.from === "admin";
          return (
            <div
              key={m._id || i}
              className={`msg ${admin ? "msg-admin" : mine ? "msg-me" : "msg-them"}`}
            >
              <div className="msg-who">
                {admin ? "Support" : mine ? "You" : "Client"}
                {m.wasMasked && <span className="msg-flag"> · contact hidden</span>}
              </div>
              <div>{m.text}</div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {/* Composer — price first, chat after payment (legacy chats keep working) */}
      {!q.chatStarted && !frozen ? (
        <div className="chat-foot" style={{ justifyContent: "center", alignItems: "center", gap: 12, fontSize: 13, color: "var(--muted)", flexWrap: "wrap" }}>
          {["held", "released"].includes(extra.linkedCase?.paymentStatus) ? (
            <>
              <span>The client paid. Continue in the case chat.</span>
              <button className="btn btn-primary btn-sm" onClick={() => nav("/chat", { state: { caseId: extra.linkedCase._id } })}>
                Open chat
              </button>
            </>
          ) : extra.linkedCase?.quote?.amount ? (
            <span>Chat with the client opens once they accept your price and pay.</span>
          ) : (
            <>
              <span>Read the query, then set your price. Chat opens after the client pays.</span>
              {(claimed || q.status === "open") && (
                <button className="btn btn-primary btn-sm" onClick={() => setQuoting(true)}>Set your price</button>
              )}
            </>
          )}
        </div>
      ) : frozen ? (
        <div className="chat-foot" style={{ justifyContent: "center", color: "var(--muted)", fontSize: 13 }}>
          This chat is paused by support while it's reviewed.
        </div>
      ) : (
        <div className="chat-foot">
          <input
            className="input"
            placeholder={claimed ? "Message the client…" : "Answer to take this query…"}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
          />
          <button className="btn btn-primary" onClick={send} disabled={sending}>
            {sending ? "…" : "Send"}
          </button>
        </div>
      )}

      <style>{`
        .chat-wrap { display: flex; flex-direction: column; height: calc(100vh - 120px); min-height: 460px; }
        .chat-head { display: flex; align-items: center; gap: 10px; padding-bottom: 12px; border-bottom: 1px solid var(--rule); }
        .chat-monitor { background: var(--maroon-tint, #f6e8ee); color: var(--maroon-deep, #722545); font-size: 11px; text-align: center; padding: 5px 10px; }
        .chat-body { flex: 1; overflow-y: auto; padding: 16px 4px; display: flex; flex-direction: column; gap: 10px; }
        .msg { max-width: 74%; padding: 9px 13px; border-radius: 12px; font-size: 13.5px; line-height: 1.45; }
        .msg-them { align-self: flex-start; background: #fff; border: 1px solid var(--rule); }
        .msg-me { align-self: flex-end; background: var(--maroon, #aa3d67); color: #fff; }
        .msg-admin { align-self: center; background: #fff8e1; border: 1px solid #ffe082; max-width: 85%; }
        .msg-who { font-size: 10px; font-weight: 700; opacity: .7; margin-bottom: 3px; }
        .msg-flag { color: #c62828; font-weight: 600; }
        .chat-foot { display: flex; gap: 8px; padding-top: 12px; border-top: 1px solid var(--rule); }
        .btn-sm { padding: 4px 10px; }
        .quote-strip { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; background: #fff8e1; border: 1px solid #ffe082; border-radius: 8px; padding: 8px 12px; margin-top: 10px; font-size: 13px; }
        .qd-overlay { position: fixed; inset: 0; background: rgba(0,0,0,.35); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 50; }
        .qd { background: #fff; border-radius: 14px; padding: 22px; width: min(460px, 100%); max-height: 92vh; overflow-y: auto; }
      `}</style>
    </div>
  );
}

// Lawyer turns the query into paid work: picks the service and sets a price.
function QuoteDialog({ q, extra, onClose, onSubmit }) {
  const lc = extra.linkedCase;
  const [f, setF] = useState({
    serviceSlug: lc?.serviceSlug || q.serviceSlug || "",
    amount: lc?.quote?.amount ? String(lc.quote.amount) : "",
    days: lc?.quote?.days ? String(lc.quote.days) : "",
    note: lc?.quote?.note || "",
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const amt = Number(f.amount) || 0;
  const fee = Math.round((amt * extra.commissionPercent) / 100);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await onSubmit({ ...f, amount: amt, days: Number(f.days) });
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  };

  return (
    <div className="qd-overlay" onClick={onClose}>
      <form className="qd" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <h2 style={{ marginTop: 0 }}>{lc?.quote?.amount ? "Revise your price" : "Set your price"}</h2>
        <p style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 0 }}>
          {q.status === "open" ? "Sending a price takes this query — other lawyers won't see it any more. " : ""}
          The client pays LexNLand, not you. Work starts once they pay; we pay you after you
          complete it.
        </p>
        <div className="field">
          <label>Service</label>
          <select className="input" required value={f.serviceSlug} onChange={set("serviceSlug")}>
            <option value="" disabled>Choose…</option>
            {extra.services.map((s) => (
              <option key={s.slug} value={s.slug}>{s.name}</option>
            ))}
            {!extra.services.some((s) => s.slug === "other-legal-work") && (
              <option value="other-legal-work">Other legal work</option>
            )}
          </select>
        </div>
        <div className="field">
          <label>Total price for the client (₹)</label>
          <input className="input mono" type="number" required min={extra.quoteLimits.min} max={extra.quoteLimits.max} value={f.amount} onChange={set("amount")} />
        </div>
        <div className="field">
          <label>Deadline — days to finish after payment</label>
          <input className="input" type="number" required min="1" max="365" placeholder="e.g. 15" value={f.days} onChange={set("days")} />
          <div className="hint">Not completed by then → the client is refunded in full and there's no payout.</div>
        </div>
        <div className="field">
          <label>What's included</label>
          <textarea rows={4} required minLength={10} value={f.note} onChange={set("note")}
            placeholder="e.g. Mutation application, follow-up with the patwari, certified copy of the new entry." />
          <div className="hint">Phone numbers and emails are hidden automatically.</div>
        </div>
        {amt > 0 && (
          <dl className="kv" style={{ gridTemplateColumns: "1fr auto", marginBottom: 14 }}>
            <dt>Client pays LexNLand</dt><dd className="mono">{rupees(amt)}</dd>
            <dt>Platform fee (~{extra.commissionPercent}%)</dt><dd className="mono">− {rupees(fee)}</dd>
            <dt>You receive</dt><dd className="mono" style={{ fontWeight: 600 }}>{rupees(amt - fee)}</dd>
          </dl>
        )}
        {err && <div className="banner banner-bad" style={{ marginBottom: 10 }}>{err}</div>}
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy} style={{ flex: 1 }}>
            {busy ? "Sending…" : "Send price to client"}
          </button>
        </div>
      </form>
    </div>
  );
}
