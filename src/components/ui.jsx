import { useEffect, useState, useRef } from "react";

// ── Formatters ──────────────────────────────────────────────
export const rupees = (n) =>
  `₹${Number(n || 0).toLocaleString("en-IN")}`;

export const fileSize = (b) => {
  if (!b) return "";
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${Math.round(b / 1024)} KB`;
  return `${(b / 1024 / 1024).toFixed(1)} MB`;
};

export const titleCase = (slug = "") =>
  slug.replace(/-/g, " ").replace(/\b\w/g, (m) => m.toUpperCase());

export const when = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  const diff = (Date.now() - d) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

export const dueIn = (iso) => {
  if (!iso) return { text: "No deadline", late: false };
  const ms = new Date(iso) - Date.now();
  const late = ms < 0;
  const h = Math.abs(Math.floor(ms / 3600000));
  if (h < 24) return { text: late ? `${h}h overdue` : `${h}h left`, late };
  const d = Math.floor(h / 24);
  return { text: late ? `${d}d overdue` : `${d}d left`, late };
};

// ══════════════════════════════════════════════════════════════
//  SIGNATURE — the accept window
//
//  Spec §6: 15-minute window, up to 15 lawyers notified, first to accept
//  wins. This is the only place on the page that raises its voice.
//
//  Time is anchored to the server clock (serverTime from the API), not the
//  browser's — a lawyer with a skewed system clock must not see a different
//  deadline from the one the server will enforce.
// ══════════════════════════════════════════════════════════════
export function AcceptWindow({ expiresAt, serverTime, totalMinutes = 15, onClose }) {
  const skewRef = useRef(0);
  const [left, setLeft] = useState(0);
  const firedRef = useRef(false);

  useEffect(() => {
    if (serverTime) skewRef.current = new Date(serverTime) - Date.now();
  }, [serverTime]);

  useEffect(() => {
    if (!expiresAt) return;
    const tick = () => {
      const nowSynced = Date.now() + skewRef.current;
      const ms = new Date(expiresAt) - nowSynced;
      setLeft(Math.max(0, ms));
      if (ms <= 0 && !firedRef.current) {
        firedRef.current = true;
        onClose?.();
      }
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [expiresAt, onClose]);

  if (!expiresAt) return null;

  const total = totalMinutes * 60 * 1000;
  const pct = Math.max(0, Math.min(100, (left / total) * 100));
  const secs = Math.floor(left / 1000);
  const mm = String(Math.floor(secs / 60)).padStart(2, "0");
  const ss = String(secs % 60).padStart(2, "0");

  const closed = left <= 0;
  const hot = !closed && left < 2 * 60 * 1000; // under 2 min → red
  const warm = !closed && !hot && pct < 50; // under half → brass

  const cls = closed ? "is-closed" : hot ? "is-hot" : warm ? "is-warm" : "";

  return (
    <div className={`window ${cls}`}>
      <div className="window-head">
        <span className="window-label">
          {closed ? "Window closed" : "Accept within"}
        </span>
        <span className="window-clock" aria-live="off">
          {closed ? "00:00" : `${mm}:${ss}`}
        </span>
      </div>
      <div
        className="window-rule"
        role="progressbar"
        aria-valuenow={secs}
        aria-valuemin={0}
        aria-valuemax={totalMinutes * 60}
        aria-label="Time left to accept this case"
      >
        <div className="window-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// ── Status pill (spec §7) ───────────────────────────────────
const STATUS = {
  waiting_for_lawyer: ["Waiting for lawyer", "pill-wait"],
  lawyer_assigned: ["Send your quote", "pill-assigned"],
  quote_sent: ["Quote sent · awaiting payment", "pill-docs"],
  in_progress: ["In progress", "pill-progress"],
  need_more_documents: ["Need more documents", "pill-docs"],
  completed: ["Completed", "pill-done"],
  cancelled: ["Cancelled", "pill-cancelled"],
  unassigned_expired: ["Not assigned", "pill-expired"],
};

export function StatusPill({ status }) {
  const [label, cls] = STATUS[status] || [titleCase(status), "pill-cancelled"];
  return <span className={`pill ${cls}`}>{label}</span>;
}

const PAY = {
  unpaid: ["Unpaid", "pill-cancelled"],
  held: ["In escrow", "pill-held"],
  released: ["Paid out", "pill-released"],
  refunded: ["Refunded", "pill-cancelled"],
  refund_pending: ["Refund pending", "pill-expired"],
};

export function PayPill({ status }) {
  const [label, cls] = PAY[status] || [status, "pill-cancelled"];
  return <span className={`pill ${cls}`}>{label}</span>;
}

export function DuePill({ deadline }) {
  const { text, late } = dueIn(deadline);
  return <span className={`pill pill-due ${late ? "is-late" : ""}`}>{text}</span>;
}

// ── Empty / loading ─────────────────────────────────────────
export function Empty({ mark = "§", title, children }) {
  return (
    <div className="empty">
      <div className="empty-mark" aria-hidden="true">{mark}</div>
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}

export function Loading({ rows = 3 }) {
  return (
    <div style={{ padding: 4 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div className="skeleton" key={i} />
      ))}
    </div>
  );
}

// ── Field ───────────────────────────────────────────────────
export function Field({ label, hint, error, children }) {
  return (
    <div className="field">
      {label && <label>{label}</label>}
      {children}
      {hint && !error && <div className="hint">{hint}</div>}
      {error && <div className="err">{error}</div>}
    </div>
  );
}

export function FileField({ label, name, accept, onPick, file, hint }) {
  return (
    <Field label={label} hint={hint}>
      <label className={`filedrop ${file ? "has-file" : ""}`}>
        <input
          type="file"
          name={name}
          accept={accept}
          style={{ display: "none" }}
          onChange={(e) => onPick(e.target.files[0])}
        />
        {file ? `✓ ${file.name}` : "Choose a file"}
      </label>
    </Field>
  );
}
