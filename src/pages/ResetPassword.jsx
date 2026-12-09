import { useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { Lawyers } from "../api/client";
import { Field } from "../components/ui";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const nav = useNavigate();
  const token = params.get("token") || "";
  const email = params.get("email") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);

  const badLink = !token || !email;

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    if (password.length < 8) {
      setErr("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setErr("Passwords don't match.");
      return;
    }
    setBusy(true);
    try {
      await Lawyers.resetPassword(email, token, password);
      setDone(true);
      setTimeout(() => nav("/login"), 2000);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <div className="auth-art">
        <div className="mark">LexNLand</div>
        <div>
          <h1>Set a new password.</h1>
          <p>Choose something you'll remember — at least 8 characters.</p>
        </div>
        <div style={{ fontSize: 11.5, color: "rgba(255,255,255,.45)", position: "relative", zIndex: 1 }}>
          Verified advocates only
        </div>
      </div>

      <div className="auth-form">
        <div className="auth-form-inner">
          {badLink ? (
            <>
              <h2>Invalid link</h2>
              <p className="sub">
                This reset link is missing information or has been altered.
                Please request a new one.
              </p>
              <Link className="btn btn-primary btn-lg" to="/forgot-password"
                style={{ textAlign: "center", display: "block", textDecoration: "none" }}>
                Request a new link
              </Link>
            </>
          ) : done ? (
            <>
              <h2>Password updated</h2>
              <p className="sub">
                You're all set. Taking you to sign in…
              </p>
              <Link className="btn btn-primary btn-lg" to="/login"
                style={{ textAlign: "center", display: "block", textDecoration: "none" }}>
                Sign in now
              </Link>
            </>
          ) : (
            <>
              <h2>New password</h2>
              <p className="sub">
                Setting a new password for <strong>{email}</strong>.
              </p>

              {err && (
                <div className="banner banner-bad">
                  <strong>Couldn't reset</strong>
                  {err}
                </div>
              )}

              <form onSubmit={submit}>
                <Field label="New password" hint="At least 8 characters.">
                  <input
                    className="input"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </Field>
                <Field label="Confirm password">
                  <input
                    className="input"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                </Field>
                <button className="btn btn-primary btn-lg" disabled={busy}>
                  {busy ? "Updating…" : "Update password"}
                </button>
              </form>

              <p style={{ marginTop: 24, fontSize: 13, color: "var(--muted)" }}>
                <Link to="/login">← Back to sign in</Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
