import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { Field, FileField } from "../components/ui";
import { Lawyers } from "../api/client";

// Spec §4 lists 14 fields plus 3 uploads. One long form would be a wall, so
// it's split by what the registrar is actually checking: who you are, that
// you're an advocate, what you do, and where to pay you.
const STEPS = ["You", "Bar Council", "Practice", "Payout"];

// The 10 services are fixed by spec §3, so if the API is unreachable (backend
// down, or not seeded yet) the form falls back to this canonical list rather
// than hanging. The server still validates specializations on submit.
const FALLBACK_SERVICES = [
  { slug: "registry", name: "Registry" },
  { slug: "sale-deed", name: "Sale Deed" },
  { slug: "agreement-to-sell", name: "Agreement to Sell" },
  { slug: "noc", name: "NOC" },
  { slug: "mutation", name: "Mutation" },
  { slug: "revenue-record-copy", name: "Revenue Record Copy" },
  { slug: "property-verification", name: "Property Verification" },
  { slug: "power-of-attorney", name: "Power of Attorney" },
  { slug: "legal-notice", name: "Legal Notice" },
  { slug: "other", name: "Other" },
];

const STATES = [
  "Andhra Pradesh", "Assam", "Bihar", "Chhattisgarh", "Delhi", "Goa", "Gujarat",
  "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala",
  "Madhya Pradesh", "Maharashtra", "Odisha", "Punjab", "Rajasthan",
  "Tamil Nadu", "Telangana", "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [services, setServices] = useState([]);
  const [svcState, setSvcState] = useState("loading"); // loading | ready | fallback
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const [f, setF] = useState({
    name: "", email: "", phone: "", password: "",
    address: "", city: "", state: "",
    barEnrollmentNumber: "", barCouncilState: "", yearsExperience: "",
    specializations: [],
    bankAccountName: "", bankAccountNumber: "", bankIfsc: "", bankName: "", upiId: "",
  });
  const [files, setFiles] = useState({ profilePhoto: null, govtId: null, barCertificate: null });

  const set = (k) => (e) => setF({ ...f, [k]: e.target?.value ?? e });

  const loadServices = () => {
    setSvcState("loading");
    Lawyers.services()
      .then((r) => {
        if (r.services?.length) {
          setServices(r.services);
          setSvcState("ready");
        } else {
          // Backend reachable but empty (not seeded) — use the canonical list.
          setServices(FALLBACK_SERVICES);
          setSvcState("fallback");
        }
      })
      .catch(() => {
        // Backend unreachable — still let them register against the fixed list.
        setServices(FALLBACK_SERVICES);
        setSvcState("fallback");
      });
  };

  useEffect(loadServices, []);

  const toggleSpec = (slug) =>
    setF((p) => ({
      ...p,
      specializations: p.specializations.includes(slug)
        ? p.specializations.filter((s) => s !== slug)
        : [...p.specializations, slug],
    }));

  const canAdvance = () => {
    if (step === 0) return f.name && f.email && f.phone && f.password.length >= 8 && f.city && f.state;
    if (step === 1) return f.barEnrollmentNumber && f.barCouncilState && files.barCertificate && files.govtId;
    if (step === 2) return f.specializations.length > 0;
    return f.bankAccountName && f.bankAccountNumber && f.bankIfsc;
  };

  const submit = async () => {
    setErr("");
    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(f).forEach(([k, v]) => {
        fd.append(k, k === "specializations" ? JSON.stringify(v) : v);
      });
      Object.entries(files).forEach(([k, v]) => v && fd.append(k, v));
      await register(fd);
      nav("/pending");
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <div className="auth-art">
        <div className="mark">LexNLand</div>
        <div>
          <h1>Apply to take property briefs.</h1>
          <p>
            We check every Bar Council enrolment by hand. Once you're verified,
            requests in your city start reaching you.
          </p>
        </div>
        <div style={{ fontSize: 11.5, color: "rgba(255,255,255,.45)", position: "relative", zIndex: 1 }}>
          Review usually takes 1–2 working days
        </div>
      </div>

      <div className="auth-form">
        <div className="auth-form-inner">
          <h2>Apply to join</h2>
          <p className="sub">
            Step {step + 1} of {STEPS.length} · {STEPS[step]}
          </p>

          <div className="steps" aria-hidden="true">
            {STEPS.map((s, i) => (
              <div
                key={s}
                className={`step ${i < step ? "is-done" : i === step ? "is-now" : ""}`}
              />
            ))}
          </div>

          {err && (
            <div className="banner banner-bad">
              <strong>Couldn't submit</strong>
              {err}
            </div>
          )}

          {/* ── Step 1 — identity ── */}
          {step === 0 && (
            <>
              <Field label="Full name">
                <input className="input" value={f.name} onChange={set("name")} required />
              </Field>
              <div className="field-2">
                <Field label="Email">
                  <input className="input" type="email" value={f.email} onChange={set("email")} />
                </Field>
                <Field label="Mobile number">
                  <input className="input" type="tel" value={f.phone} onChange={set("phone")} />
                </Field>
              </div>
              <Field label="Password" hint="At least 8 characters.">
                <input
                  className="input"
                  type="password"
                  autoComplete="new-password"
                  value={f.password}
                  onChange={set("password")}
                />
              </Field>
              <Field label="Address">
                <textarea value={f.address} onChange={set("address")} />
              </Field>
              <div className="field-2">
                <Field label="City" hint="Cases in your city reach you first.">
                  <input className="input" value={f.city} onChange={set("city")} />
                </Field>
                <Field label="State">
                  <select value={f.state} onChange={set("state")}>
                    <option value="">Select</option>
                    {STATES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <FileField
                label="Profile photo"
                accept="image/*"
                file={files.profilePhoto}
                onPick={(v) => setFiles({ ...files, profilePhoto: v })}
                hint="Optional. Customers never see your contact details, only your name and photo."
              />
            </>
          )}

          {/* ── Step 2 — credentials ── */}
          {step === 1 && (
            <>
              <Field label="Bar Council enrolment number" hint="e.g. P/1234/2015">
                <input
                  className="input mono"
                  value={f.barEnrollmentNumber}
                  onChange={set("barEnrollmentNumber")}
                />
              </Field>
              <div className="field-2">
                <Field label="Bar Council state">
                  <select value={f.barCouncilState} onChange={set("barCouncilState")}>
                    <option value="">Select</option>
                    <option>Punjab &amp; Haryana</option>
                    <option>Delhi</option>
                    {STATES.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Years of experience">
                  <input
                    className="input"
                    type="number"
                    min="0"
                    value={f.yearsExperience}
                    onChange={set("yearsExperience")}
                  />
                </Field>
              </div>
              <FileField
                label="Bar Council certificate"
                accept="image/*,.pdf"
                file={files.barCertificate}
                onPick={(v) => setFiles({ ...files, barCertificate: v })}
              />
              <FileField
                label="Government ID"
                accept="image/*,.pdf"
                file={files.govtId}
                onPick={(v) => setFiles({ ...files, govtId: v })}
                hint="Aadhaar or PAN. Used for verification only."
              />
            </>
          )}

          {/* ── Step 3 — specialisation ── */}
          {step === 2 && (
            <>
              <Field
                label="What do you take on?"
                hint="You'll only be sent requests for the services you pick. You can change this later."
              >
                <div className="chips">
                  {services.map((s) => (
                    <button
                      type="button"
                      key={s.slug}
                      className={`chip ${f.specializations.includes(s.slug) ? "is-on" : ""}`}
                      onClick={() => toggleSpec(s.slug)}
                      aria-pressed={f.specializations.includes(s.slug)}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              </Field>
              {svcState === "loading" && (
                <p style={{ fontSize: 13, color: "var(--muted)" }}>Loading services…</p>
              )}
              {svcState === "fallback" && (
                <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 12 }}>
                  Showing the standard service list — we'll confirm your
                  selections when your application is reviewed.
                </p>
              )}
            </>
          )}

          {/* ── Step 4 — payout ── */}
          {step === 3 && (
            <>
              <div className="banner banner-warn">
                <strong>How you get paid</strong>
                The customer pays LexNLand up front. We hold it until you mark the
                case complete, then release your share minus platform commission.
              </div>
              <Field label="Account holder name">
                <input className="input" value={f.bankAccountName} onChange={set("bankAccountName")} />
              </Field>
              <Field label="Account number">
                <input className="input mono" value={f.bankAccountNumber} onChange={set("bankAccountNumber")} />
              </Field>
              <div className="field-2">
                <Field label="IFSC">
                  <input className="input mono" value={f.bankIfsc} onChange={set("bankIfsc")} />
                </Field>
                <Field label="Bank name">
                  <input className="input" value={f.bankName} onChange={set("bankName")} />
                </Field>
              </div>
              <Field label="UPI ID" hint="Optional. Used for smaller payouts.">
                <input className="input" value={f.upiId} onChange={set("upiId")} />
              </Field>
            </>
          )}

          <div style={{ display: "flex", gap: 8, marginTop: 24 }}>
            {step > 0 && (
              <button className="btn btn-ghost" onClick={() => setStep(step - 1)}>
                Back
              </button>
            )}
            {step < STEPS.length - 1 ? (
              <button
                className="btn btn-primary"
                style={{ flex: 1 }}
                disabled={!canAdvance()}
                onClick={() => setStep(step + 1)}
              >
                Continue
              </button>
            ) : (
              <button
                className="btn btn-primary"
                style={{ flex: 1 }}
                disabled={!canAdvance() || busy}
                onClick={submit}
              >
                {busy ? "Submitting…" : "Submit application"}
              </button>
            )}
          </div>

          <p style={{ marginTop: 20, fontSize: 13, color: "var(--muted)" }}>
            Already registered? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
