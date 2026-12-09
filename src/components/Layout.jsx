import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth, useToast } from "../auth/AuthContext";
import { Lawyers } from "../api/client";

// Spec §5 — "Lawyers can view the following sections."
const NAV = [
  { to: "/requests", label: "New Requests", key: "newRequests", live: true },
  { to: "/queries", label: "Legal Queries" },
  { to: "/cases", label: "Active Cases", key: "activeCases" },
  { to: "/completed", label: "Completed", key: "completedCases" },
  { to: "/earnings", label: "Earnings" },
  { to: "/chat", label: "Chat", key: "unreadChats" },
  { to: "/profile", label: "Profile" },
];

export default function Layout() {
  const { lawyer, logout, patch } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [stats, setStats] = useState({});
  const [busy, setBusy] = useState(false);

  // Refresh counts every 30s so the New Requests badge is trustworthy.
  useEffect(() => {
    let alive = true;
    const load = () =>
      Lawyers.dashboard()
        .then((r) => alive && setStats(r.stats))
        .catch(() => {});
    load();
    const t = setInterval(load, 30000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  const toggleAvailable = async (on) => {
    setBusy(true);
    try {
      await patch({ isAvailable: on });
      toast.good(on ? "You're taking new work" : "You won't get new requests");
    } catch (e) {
      toast.bad(e.message);
    } finally {
      setBusy(false);
    }
  };

  const signOut = () => {
    logout();
    nav("/login");
  };

  const atCapacity = lawyer.activeCaseCount >= lawyer.maxActiveCases;

  return (
    <div className="shell">
      <aside className="rail">
        <div className="rail-brand">
          <strong>LexNLand</strong>
          <span>Lawyer Panel</span>
        </div>

        <nav className="rail-nav">
          {NAV.map((n) => {
            const count = n.key ? stats[n.key] : null;
            return (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) => `rail-link ${isActive ? "is-active" : ""}`}
              >
                {n.label}
                {count > 0 && (
                  <span className={`count ${n.live ? "is-live" : ""}`}>{count}</span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="rail-foot">
          <div className="who">{lawyer.name}</div>
          <div className="where">
            {lawyer.city}, {lawyer.state}
          </div>

          {/* Spec §6 Step 2 — "Available for new work" */}
          <label className="avail">
            <input
              type="checkbox"
              checked={lawyer.isAvailable}
              disabled={busy}
              onChange={(e) => toggleAvailable(e.target.checked)}
            />
            <span>
              {atCapacity
                ? `At limit (${lawyer.activeCaseCount}/${lawyer.maxActiveCases})`
                : lawyer.isAvailable
                  ? `Taking work (${lawyer.activeCaseCount}/${lawyer.maxActiveCases})`
                  : "Not taking work"}
            </span>
          </label>

          <button onClick={signOut}>Sign out</button>
        </div>
      </aside>

      <main className="main">
        <Outlet context={{ stats }} />
      </main>
    </div>
  );
}
