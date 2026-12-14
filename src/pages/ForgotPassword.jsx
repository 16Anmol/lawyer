import { useState } from "react";
import { Link } from "react-router-dom";
import { Lawyers } from "../api/client";
import { Field } from "../components/ui";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [notRegistered, setNotRegistered] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setNotRegistered(false);
    setBusy(true);
    try {
      await Lawyers.forgotPassword(email.trim());
      setSent(true);
    } catch (e) {
      if (e.reason === "not_registered") setNotRegistered(true);
      else setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <div className="auth-art">
        <div className="mark">LexNLand</div>
        <div>
          <h1>Forgot your password?</h1>
          <p>Enter your email and we'll send you a link to set a new one.</p>
        </div>
        <div style={{ fontSize: 11.5, color: "rgba(255,255,255,.45)", position: "relative", zIndex: 1 }}>
          Verified advocates only
        </div>
      </div>

      <div className="auth-form">
        <div className="auth-form-inner">
          {sent ? (
            <>
              <h2>Check your email</h2>
              <p className="sub">
                We've sent a reset link to <strong>{email.trim()}</strong>.
                The link is valid for one hour.
              </p>
              <div className="banner banner-warn" style={{ marginTop: 8 }}>
                <strong>Didn't get it?</strong>
                Check your spam folder, or{" "}
                <a
                  href="#retry"
                  onClick={(e) => {
                    e.preventDefault();
                    setSent(false);
                  }}
                >
                  try again
                </a>
                .
              </div>
              <p style={{ marginTop: 24, fontSize: 13 }}>
                <Link to="/login">← Back to sign in</Link>
              </p>
            </>
          ) : (
            <>
              <h2>Reset password</h2>
              <p className="sub">
                Enter the email you registered with and we'll send you a reset link.
              </p>

              {notRegistered && (
                <div className="banner banner-bad">
                  <strong>Account not registered</strong>
                  No lawyer account exists with this email. Check the spelling, or{" "}
                  <Link to="/register">create an account</Link>.
                </div>
              )}

              {err && (
                <div className="banner banner-bad">
                  <strong>Something went wrong</strong>
                  {err}
                </div>
              )}

              <form onSubmit={submit}>
                <Field label="Email">
                  <input
                    className="input"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setNotRegistered(false);
                    }}
                  />
                </Field>
                <button className="btn btn-primary btn-lg" disabled={busy}>
                  {busy ? "Sending…" : "Send reset link"}
                </button>
              </form>

              <p style={{ marginTop: 24, fontSize: 13, color: "var(--muted)" }}>
                Remembered it? <Link to="/login">Sign in</Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}