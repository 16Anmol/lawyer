import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Lawyers } from "../api/client";
import { useToast } from "../auth/AuthContext";
import {
  StatusPill, DuePill, PayPill, Empty, Loading, rupees, titleCase, when,
} from "../components/ui";

export default function Cases({ mode = "active" }) {
  const toast = useToast();
  const [cases, setCases] = useState(null);

  useEffect(() => {
    setCases(null);
    Lawyers.cases(mode)
      .then((r) => setCases(r.cases))
      .catch((e) => {
        toast.bad(e.message);
        setCases([]);
      });
  }, [mode, toast]);

  const isCompleted = mode === "completed";

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">{isCompleted ? "Archive" : "Ongoing"}</span>
          <h1>{isCompleted ? "Completed Cases" : "Active Cases"}</h1>
          <p>
            {isCompleted
              ? "Cases you've finished. Payouts released once the platform confirms."
              : "Cases you've accepted. Deadlines are set from the service turnaround time."}
          </p>
        </div>
      </div>

      {cases === null ? (
        <Loading rows={3} />
      ) : cases.length === 0 ? (
        <div className="list">
          <Empty
            mark={isCompleted ? "✓" : "§"}
            title={isCompleted ? "No completed cases yet" : "No active cases"}
          >
            {isCompleted
              ? "Cases you complete will be archived here with their payout status."
              : "Accept a request and it'll appear here. Head to New Requests to see what's waiting."}
          </Empty>
        </div>
      ) : (
        <div className="list">
          {cases.map((c) => (
            <Link className="row" to={`/cases/${c._id}`} key={c._id}>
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
                  {c.payment?.lawyerPayout ? (
                    <>Your share <b>{rupees(c.payment.lawyerPayout)}</b></>
                  ) : c.quote?.amount ? (
                    <>Quoted <b>{rupees(c.quote.amount)}</b></>
                  ) : (
                    <b>Quote needed</b>
                  )}
                </span>
                {isCompleted ? (
                  <>
                    <PayPill status={c.payment?.status} />
                    <span>Completed {when(c.completedAt)}</span>
                  </>
                ) : (
                  <DuePill deadline={c.deadline} />
                )}
              </div>
              {c.status === "need_more_documents" && c.statusNote && (
                <p style={{ fontSize: 12.5, color: "#8a6425", margin: "8px 0 0" }}>
                  Waiting on: {c.statusNote}
                </p>
              )}
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
