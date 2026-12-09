import { useAuth } from "../auth/AuthContext";
import { useNavigate } from "react-router-dom";

// Spec §4 — only verified lawyers receive cases. Pending, rejected and
// suspended lawyers land here instead of the dashboard.
export default function Pending() {
  const { lawyer, logout } = useAuth();
  const nav = useNavigate();
  const status = lawyer?.status || "pending";

  const copy = {
    pending: {
      mark: "⏳",
      title: "Application under review",
      body: "We're verifying your Bar Council enrolment. This usually takes one to two working days. We'll email you the moment you're approved — then requests in your area start reaching you.",
    },
    rejected: {
      mark: "—",
      title: "Application not approved",
      body:
        lawyer?.rejectionNote ||
        "We weren't able to verify your registration. If you think this is a mistake, reply to our email with corrected documents.",
    },
    suspended: {
      mark: "⚠",
      title: "Account suspended",
      body: "Your account is currently suspended and can't receive new cases. Please contact support to resolve this.",
    },
  }[status];

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: 24,
        background: "var(--paper)",
      }}
    >
      <div
        style={{
          maxWidth: 460,
          textAlign: "center",
          background: "var(--card)",
          border: "1px solid var(--rule)",
          borderRadius: "var(--r-lg)",
          padding: 40,
        }}
      >
        <div style={{ fontSize: 40, marginBottom: 12 }} aria-hidden="true">
          {copy.mark}
        </div>
        <h1 style={{ fontSize: 24, marginBottom: 12 }}>{copy.title}</h1>
        <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.6 }}>
          {copy.body}
        </p>
        <button
          className="btn btn-ghost"
          style={{ marginTop: 24 }}
          onClick={() => {
            logout();
            nav("/login");
          }}
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
