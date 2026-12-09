import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { Lawyers, ApiError } from "../api/client";
import { useToast } from "../auth/AuthContext";
import {
  AcceptWindow, StatusPill, PayPill, DuePill, Loading,
  rupees, titleCase, fileSize, when,
} from "../components/ui";

export default function CaseDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const toast = useToast();
  const [c, setC] = useState(null);
  const [serverTime, setServerTime] = useState(null);
  const [busy, setBusy] = useState(false);
  const [commission, setCommission] = useState(20);
  const [limits, setLimits] = useState({ min: 100, max: 500000 });
  const [q, setQ] = useState({ amount: "", days: "", note: "" });
  const [editingQuote, setEditingQuote] = useState(false);
  const [deadline, setDeadline] = useState(null);
  const fileRef = useRef();

  const load = () =>
    Lawyers.case(id)
      .then((r) => {
        setC(r.case);
        setServerTime(r.serverTime);
        if (r.commissionPercent != null) setCommission(r.commissionPercent);
        if (r.quoteLimits) setLimits(r.quoteLimits);
        setDeadline(r.effectiveDeadline || null);
      })
      .catch((e) => {
        toast.bad(e.message);
        nav("/cases");
      });

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!c) return <Loading rows={4} />;

  const isWaiting = c.status === "waiting_for_lawyer";
  const isMine = ["lawyer_assigned", "quote_sent", "in_progress", "need_more_documents"].includes(c.status);
  const isPaid = ["held", "released"].includes(c.payment?.status);
  const canQuote = ["lawyer_assigned", "quote_sent"].includes(c.status) && !isPaid;
  const showQuoteForm = canQuote && (c.status === "lawyer_assigned" || editingQuote);
  const amt = Number(q.amount) || 0;
  const fee = Math.round((amt * commission) / 100);

  const openRevise = () => {
    setQ({
      amount: String(c.quote?.amount || ""),
      days: c.quote?.days ? String(c.quote.days) : "",
      note: c.quote?.note || "",
    });
    setEditingQuote(true);
  };

  const submitQuote = (e) => {
    e.preventDefault();
    act(async () => {
      const r = await Lawyers.sendQuote(id, {
        amount: amt,
        days: q.days ? Number(q.days) : null,
        note: q.note,
      });
      setEditingQuote(false);
      if (r.masked) toast.show("Contact details in your note were hidden.");
    }, "Quote sent to the client.");
  };
  const hasDeliverable = c.documents?.some((d) => d.isDeliverable);

  const act = async (fn, okMsg) => {
    setBusy(true);
    try {
      await fn();
      if (okMsg) toast.good(okMsg);
      await load();
    } catch (e) {
      if (e instanceof ApiError && e.reason === "already_assigned") {
        toast.show("Another lawyer took this one first.");
        nav("/requests");
      } else {
        toast.bad(e.message);
      }
    } finally {
      setBusy(false);
    }
  };

  const askDocs = () => {
    const note = prompt("What do you need from the customer?");
    if (note) act(() => Lawyers.setStatus(id, "need_more_documents", note), "Customer notified.");
  };

  const uploadDeliverable = async (e) => {
    const files = e.target.files;
    if (!files?.length) return;
    await act(() => Lawyers.uploadDeliverable(id, files), "Final document uploaded.");
  };

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow mono">{c.caseId}</span>
          <h1>{c.service?.name || titleCase(c.serviceSlug)}</h1>
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <StatusPill status={c.status} />
            {c.payment?.status && <PayPill status={c.payment.status} />}
            {c.deadline && isMine && <DuePill deadline={c.deadline} />}
          </div>
        </div>
        <Link className="btn btn-ghost" to={isWaiting ? "/requests" : "/cases"}>
          ← Back
        </Link>
      </div>

      {isPaid && deadline && ["in_progress", "need_more_documents"].includes(c.status) && (
        <DeadlineBanner deadline={deadline} paused={c.status === "need_more_documents"} />
      )}

      {c.status === "lawyer_assigned" && c.statusNote && (
        <div className="banner banner-warn">
          <strong>Client asked for a revised quote</strong>
          {c.statusNote}
        </div>
      )}

      {c.status === "need_more_documents" && (
        <div className="banner banner-warn">
          <strong>You've asked for more documents</strong>
          {c.statusNote || "Waiting on the customer to upload what you requested."}
        </div>
      )}

      <div className="detail-grid">
        <div>
          <div className="panel">
            <h2>The request</h2>
            <p style={{ fontSize: 14, lineHeight: 1.6, margin: 0 }}>
              {c.description || "No description provided."}
            </p>

            {c.details && Object.keys(c.details).length > 0 && (
              <dl className="kv" style={{ marginTop: 20 }}>
                {Object.entries(c.details).map(([k, v]) => (
                  <div style={{ display: "contents" }} key={k}>
                    <dt>{titleCase(k.replace(/([A-Z])/g, "-$1"))}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          <div className="panel">
            <h2>Documents</h2>
            {c.documents?.length ? (
              c.documents.map((d) => (
                <a
                  key={d._id || d.url}
                  className={`doc ${d.isDeliverable ? "is-deliverable" : ""}`}
                  href={d.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  <span className="doc-ico">
                    {d.isDeliverable ? "OUT" : (d.mime || "").split("/")[1]?.slice(0, 3).toUpperCase() || "DOC"}
                  </span>
                  <span>
                    {d.name || "Document"}
                    <br />
                    <span style={{ fontSize: 11, color: "var(--faint)" }}>
                      {d.isDeliverable ? "Your deliverable" : `From customer · ${when(d.at)}`}
                    </span>
                  </span>
                  <span className="doc-size mono">{fileSize(d.size)}</span>
                </a>
              ))
            ) : (
              <p style={{ fontSize: 13, color: "var(--muted)", margin: 0 }}>
                No documents attached yet.
              </p>
            )}
          </div>
        </div>

        {/* ── Action rail ── */}
        <div>
          {showQuoteForm ? (
            <form className="panel" onSubmit={submitQuote}>
              <h2>{c.quote?.revision ? "Revise your quote" : "Send your price"}</h2>
              <p style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 0 }}>
                Review the details and documents, then quote the full price for this work.
                The client pays LexNLand; we pay you after you complete the case.
              </p>
              <div className="field">
                <label>Total price for the client (₹)</label>
                <input
                  className="input mono"
                  type="number"
                  min={limits.min}
                  max={limits.max}
                  required
                  value={q.amount}
                  onChange={(e) => setQ({ ...q, amount: e.target.value })}
                />
              </div>
              <div className="field">
                <label>Deadline — days to finish after payment</label>
                <input
                  className="input"
                  type="number"
                  min="1"
                  max="365"
                  required
                  placeholder="e.g. 15"
                  value={q.days}
                  onChange={(e) => setQ({ ...q, days: e.target.value })}
                />
                <div className="hint">
                  If the case isn't marked complete by then, the client is refunded in full and you
                  get nothing. Time spent waiting for the client's documents doesn't count
                  (up to 15 days). Keep some buffer.
                </div>
              </div>
              <div className="field">
                <label>What's included</label>
                <textarea
                  rows={4}
                  required
                  minLength={10}
                  placeholder="e.g. Drafting sale deed, stamp duty calculation, one visit to the sub-registrar."
                  value={q.note}
                  onChange={(e) => setQ({ ...q, note: e.target.value })}
                />
                <div className="hint">Don't share phone numbers or emails — they are hidden automatically.</div>
              </div>
              {amt > 0 && (
                <dl className="kv" style={{ gridTemplateColumns: "1fr auto", marginBottom: 14 }}>
                  <dt>Client pays LexNLand</dt>
                  <dd className="mono">{rupees(amt)}</dd>
                  <dt>Platform fee ({commission}%)</dt>
                  <dd className="mono">− {rupees(fee)}</dd>
                  <dt>You receive</dt>
                  <dd className="mono" style={{ color: "var(--brass)", fontWeight: 600 }}>{rupees(amt - fee)}</dd>
                </dl>
              )}
              <button className="btn btn-primary btn-lg" disabled={busy} type="submit">
                {c.quote?.revision ? "Send revised quote" : "Send quote to client"}
              </button>
              {editingQuote && (
                <button
                  type="button"
                  className="btn btn-ghost btn-lg"
                  style={{ marginTop: 8 }}
                  onClick={() => setEditingQuote(false)}
                >
                  Cancel
                </button>
              )}
            </form>
          ) : (
            <div className="panel">
              <h2>Payment</h2>
              {c.status === "quote_sent" && (
                <p style={{ fontSize: 12.5, margin: "0 0 12px", color: "var(--muted)" }}>
                  Quote sent {when(c.quote?.sentAt)}. Waiting for the client to pay.
                  {c.quote?.days ? ` Deadline: ${c.quote.days} days after payment.` : ""}
                </p>
              )}
              <dl className="kv" style={{ gridTemplateColumns: "1fr auto" }}>
                <dt>Client pays</dt>
                <dd className="mono">{rupees(isPaid ? c.payment?.amount : c.quote?.amount)}</dd>
                <dt>Your share</dt>
                <dd className="mono" style={{ color: "var(--brass)", fontWeight: 600 }}>
                  {rupees(
                    isPaid
                      ? c.payment?.lawyerPayout
                      : (c.quote?.amount || 0) - Math.round(((c.quote?.amount || 0) * commission) / 100),
                  )}
                </dd>
              </dl>
              <p style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 12, marginBottom: 0 }}>
                {isPaid
                  ? c.payment?.status === "released"
                    ? "LexNLand has paid you for this case."
                    : "Paid to LexNLand. We pay you after you mark the case complete."
                  : "Never accept money from the client directly — all payments go through LexNLand."}
              </p>
              {c.status === "quote_sent" && (
                <button className="btn btn-ghost btn-lg" style={{ marginTop: 12 }} onClick={openRevise}>
                  Revise quote
                </button>
              )}
            </div>
          )}

          <div className="panel">
            <h2>What now?</h2>

            {isWaiting && (
              <>
                <AcceptWindow
                  expiresAt={c.assignment?.windowExpiresAt}
                  serverTime={serverTime}
                  onClose={load}
                />
                <button
                  className="btn btn-primary btn-lg"
                  style={{ marginTop: 12 }}
                  disabled={busy}
                  onClick={() => act(() => Lawyers.accept(id), "Case is yours.")}
                >
                  Accept this case
                </button>
                <button
                  className="btn btn-danger btn-lg"
                  style={{ marginTop: 8 }}
                  disabled={busy}
                  onClick={() => act(() => Lawyers.reject(id))}
                >
                  Pass
                </button>
              </>
            )}

            {canQuote && (
              <p style={{ fontSize: 13, margin: "0 0 4px", color: "var(--muted)" }}>
                {c.status === "lawyer_assigned"
                  ? "Send your price. Work starts once the client pays."
                  : "Waiting for the client to pay. Chat opens once they pay."}
              </p>
            )}

            {isMine && (
              <>
                {isPaid && c.status !== "completed" && (
                  <div style={{ display: "grid", gap: 8 }}>
                    {c.status === "need_more_documents" ? (
                      <button
                        className="btn btn-ghost btn-lg"
                        disabled={busy}
                        onClick={() => act(() => Lawyers.setStatus(id, "in_progress"), "Back in progress — deadline clock resumed.")}
                      >
                        Documents received — resume work
                      </button>
                    ) : (
                      <button className="btn btn-ghost btn-lg" disabled={busy} onClick={askDocs}>
                        Request more documents
                      </button>
                    )}

                    <label className="btn btn-ghost btn-lg" style={{ textAlign: "center", cursor: "pointer" }}>
                      <input
                        ref={fileRef}
                        type="file"
                        multiple
                        style={{ display: "none" }}
                        onChange={uploadDeliverable}
                      />
                      {hasDeliverable ? "Upload another deliverable" : "Upload final document"}
                    </label>

                    <button
                      className="btn btn-primary btn-lg"
                      disabled={busy}
                      onClick={() => act(() => Lawyers.complete(id), "Case completed. Payout queued.")}
                    >
                      Mark completed
                    </button>
                    {c.service?.hasDeliverable && !hasDeliverable && (
                      <p style={{ fontSize: 11.5, color: "var(--muted)", margin: 0 }}>
                        Upload the final document before completing.
                      </p>
                    )}
                  </div>
                )}
                <Link
                  className="btn btn-ghost btn-lg"
                  to="/chat"
                  state={{ caseId: c._id }}
                  style={{ marginTop: 8, textAlign: "center", display: "block" }}
                >
                  Open chat
                </Link>
              </>
            )}

            {c.status === "completed" && (
              <p style={{ fontSize: 13, color: "var(--good)", margin: 0 }}>
                ✓ Completed {when(c.completedAt)}. Payout {c.payment?.status === "released" ? "released" : "pending"}.
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

// Countdown to the refund deadline. Red in the last 48 hours.
function DeadlineBanner({ deadline, paused }) {
  const ms = new Date(deadline) - Date.now();
  const hours = Math.max(0, Math.floor(ms / 3600000));
  const days = Math.floor(hours / 24);
  const left = days >= 1 ? `${days} day${days === 1 ? "" : "s"} ${hours % 24}h` : `${hours}h`;
  const urgent = ms < 48 * 3600000;
  const date = new Date(deadline).toLocaleString("en-IN", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
  });
  return (
    <div className={`banner ${urgent && !paused ? "banner-bad" : "banner-warn"}`}>
      <strong>
        {paused ? "Deadline paused — waiting for the client's documents" : `Complete by ${date} · ${left} left`}
      </strong>
      {paused
        ? `Currently ${date}. The clock resumes when you set the case back to In progress (pause allowance: 15 days in total).`
        : "If the case isn't marked complete by then, the client gets a full refund automatically and there's no payout."}
    </div>
  );
}
