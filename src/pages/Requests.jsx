import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { Lawyers, ApiError } from "../api/client";
import { useToast } from "../auth/AuthContext";
import {
  AcceptWindow, StatusPill, Empty, Loading, rupees, titleCase,
} from "../components/ui";

export default function Requests() {
  const toast = useToast();
  const [reqs, setReqs] = useState(null);
  const [serverTime, setServerTime] = useState(null);
  const [acting, setActing] = useState("");

  const load = useCallback(async () => {
    try {
      const r = await Lawyers.requests();
      setReqs(r.requests);
      setServerTime(r.serverTime);
    } catch (e) {
      toast.bad(e.message);
      setReqs([]);
    }
  }, [toast]);

  useEffect(() => {
    load();
    // New offers can arrive any time; refresh often while this tab is open.
    const t = setInterval(load, 20000);
    return () => clearInterval(t);
  }, [load]);

  const accept = async (id) => {
    setActing(id);
    try {
      await Lawyers.accept(id);
      toast.good("Case is yours. It's now in Active Cases.");
      setReqs((r) => r.filter((c) => c._id !== id));
    } catch (e) {
      // Spec §6 Step 5 — losing the race is a normal outcome, not an error.
      if (e instanceof ApiError && e.reason === "already_assigned") {
        toast.show("Another lawyer took this one first.");
      } else if (e.reason === "window_closed") {
        toast.show("That window just closed.");
      } else {
        toast.bad(e.message);
      }
      setReqs((r) => r.filter((c) => c._id !== id));
    } finally {
      setActing("");
    }
  };

  const reject = async (id) => {
    setActing(id);
    try {
      await Lawyers.reject(id);
      setReqs((r) => r.filter((c) => c._id !== id));
    } catch (e) {
      toast.bad(e.message);
    } finally {
      setActing("");
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Live</span>
          <h1>New Requests</h1>
          <p>
            First to accept gets the case. When the window closes, the request
            moves on to other lawyers.
          </p>
        </div>
      </div>

      {reqs === null ? (
        <Loading rows={3} />
      ) : reqs.length === 0 ? (
        <div className="list">
          <Empty mark="§" title="Nothing waiting right now">
            When a customer requests a service you handle in your area, it shows
            up here with a 15-minute window to accept. Keep this tab open.
          </Empty>
        </div>
      ) : (
        <div className="list">
          {reqs.map((c) => (
            <div className="row" key={c._id}>
              <div className="row-top">
                <span className="row-id mono">{c.caseId}</span>
                <span className="row-title">
                  {c.service?.name || titleCase(c.serviceSlug)}
                </span>
                <StatusPill status={c.status} />
              </div>

              <div className="row-meta">
                <span>
                  <b>{c.city}</b>, {c.state}
                </span>
                <span>
                  {c.payment?.lawyerPayout
                    ? <>Your share <b>{rupees(c.payment.lawyerPayout)}</b></>
                    : <>You set the price after accepting</>}
                </span>
                <span>{titleCase(c.assignment?.tier || "")}</span>
              </div>

              {c.description && (
                <p
                  style={{
                    fontSize: 13,
                    color: "var(--muted)",
                    margin: "10px 0 0",
                    maxWidth: "70ch",
                  }}
                >
                  {c.description.length > 180
                    ? c.description.slice(0, 180) + "…"
                    : c.description}
                </p>
              )}

              <AcceptWindow
                expiresAt={c.assignment?.windowExpiresAt}
                serverTime={serverTime}
                onClose={() =>
                  setReqs((r) => (r ? r.filter((x) => x._id !== c._id) : r))
                }
              />

              <div className="row-actions">
                <button
                  className="btn btn-primary"
                  disabled={acting === c._id}
                  onClick={() => accept(c._id)}
                >
                  {acting === c._id ? "Accepting…" : "Accept case"}
                </button>
                <Link className="btn btn-ghost" to={`/cases/${c._id}`}>
                  View details
                </Link>
                <button
                  className="btn btn-danger"
                  disabled={acting === c._id}
                  onClick={() => reject(c._id)}
                >
                  Pass
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
