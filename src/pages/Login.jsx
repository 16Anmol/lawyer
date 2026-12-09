import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { Field } from "../components/ui";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      await login(email, password);
      nav("/requests");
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
          <h1>Property law, one brief at a time.</h1>
          <p>
            Requests come to you by location and specialisation. First to accept
            takes the case.
          </p>
        </div>
        <div style={{ fontSize: 11.5, color: "rgba(255,255,255,.45)", position: "relative", zIndex: 1 }}>
          Verified advocates only
        </div>
      </div>

      <div className="auth-form">
        <div className="auth-form-inner">
          <h2>Sign in</h2>
          <p className="sub">Use the email you registered with.</p>

          {err && (
            <div className="banner banner-bad">
              <strong>Couldn't sign in</strong>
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
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field label="Password">
              <input
                className="input"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            <button className="btn btn-primary btn-lg" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <p style={{ marginTop: 16, fontSize: 13 }}>
            <Link to="/forgot-password">Forgot your password?</Link>
          </p>

          <p style={{ marginTop: 12, fontSize: 13, color: "var(--muted)" }}>
            Not registered yet? <Link to="/register">Apply to join</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
