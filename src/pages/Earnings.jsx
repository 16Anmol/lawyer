import { useEffect, useState } from "react";
import { Lawyers } from "../api/client";
import { useToast } from "../auth/AuthContext";
import { Empty, Loading, PayPill, rupees, when } from "../components/ui";

const MONTHS = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function Earnings() {
  const toast = useToast();
  const [data, setData] = useState(null);

  useEffect(() => {
    Lawyers.earnings()
      .then(setData)
      .catch((e) => {
        toast.bad(e.message);
        setData({ entries: [], byMonth: [] });
      });
  }, [toast]);

  if (!data) return <Loading rows={4} />;

  const released = data.entries.filter((e) => e.status === "released");
  const held = data.entries.filter((e) => e.status === "held");
  const totalReleased = released.reduce((s, e) => s + e.amount, 0);
  const totalHeld = held.reduce((s, e) => s + e.amount, 0);
  const peak = Math.max(1, ...data.byMonth.map((m) => m.total));

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Ledger</span>
          <h1>Earnings</h1>
          <p>Your share of each case, after platform commission.</p>
        </div>
      </div>

      <div className="stats">
        <div className="stat is-money">
          <span className="stat-n mono">{rupees(totalReleased)}</span>
          <span className="stat-l">Paid out</span>
        </div>
        <div className="stat">
          <span className="stat-n mono" style={{ color: "#8a6425" }}>
            {rupees(totalHeld)}
          </span>
          <span className="stat-l">In escrow</span>
        </div>
        <div className="stat">
          <span className="stat-n mono">{released.length}</span>
          <span className="stat-l">Cases paid</span>
        </div>
        <div className="stat">
          <span className="stat-n mono">
            {rupees(released.length ? Math.round(totalReleased / released.length) : 0)}
          </span>
          <span className="stat-l">Avg per case</span>
        </div>
      </div>

      {data.byMonth.length > 0 && (
        <div className="panel">
          <h2>Last 12 months</h2>
          <div className="bars">
            {data.byMonth
              .slice()
              .reverse()
              .map((m) => (
                <div className="bar" key={`${m.year}-${m.month}`} title={rupees(m.total)}>
                  <i style={{ height: `${(m.total / peak) * 100}%` }} />
                  <span>{MONTHS[m.month]}</span>
                </div>
              ))}
          </div>
        </div>
      )}

      <div className="panel" style={{ marginTop: 28 }}>
        <h2>Recent cases</h2>
        {data.entries.length === 0 ? (
          <Empty mark="₹" title="No earnings yet">
            Once you complete cases, each payout shows up here with its status.
          </Empty>
        ) : (
          <table className="ledger">
            <thead>
              <tr>
                <th>Case</th>
                <th>Service</th>
                <th>When</th>
                <th>Status</th>
                <th style={{ textAlign: "right" }}>Your share</th>
              </tr>
            </thead>
            <tbody>
              {data.entries.map((e) => (
                <tr key={e.caseId}>
                  <td className="mono" style={{ fontSize: 12 }}>{e.caseId}</td>
                  <td>{e.service}</td>
                  <td style={{ color: "var(--muted)" }}>{when(e.at)}</td>
                  <td><PayPill status={e.status} /></td>
                  <td className="amt">{rupees(e.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
