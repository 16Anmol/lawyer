import { useEffect, useState } from "react";
import { useAuth, useToast } from "../auth/AuthContext";
import { Lawyers } from "../api/client";
import { Field } from "../components/ui";

export default function Profile() {
  const { lawyer, patch } = useAuth();
  const toast = useToast();
  const [services, setServices] = useState([]);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({
    name: lawyer.name || "",
    phone: lawyer.phone || "",
    address: lawyer.address || "",
    city: lawyer.city || "",
    state: lawyer.state || "",
    yearsExperience: lawyer.yearsExperience || 0,
    maxActiveCases: lawyer.maxActiveCases || 5,
    specializations: lawyer.specializations || [],
  });

  useEffect(() => {
    Lawyers.services().then((r) => setServices(r.services)).catch(() => {});
  }, []);

  const set = (k) => (e) => setF({ ...f, [k]: e.target?.value ?? e });
  const toggleSpec = (slug) =>
    setF((p) => ({
      ...p,
      specializations: p.specializations.includes(slug)
        ? p.specializations.filter((s) => s !== slug)
        : [...p.specializations, slug],
    }));

  const save = async () => {
    setBusy(true);
    try {
      await patch({ ...f, yearsExperience: Number(f.yearsExperience), maxActiveCases: Number(f.maxActiveCases) });
      toast.good("Profile saved.");
    } catch (e) {
      toast.bad(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <span className="eyebrow">Account</span>
          <h1>Profile</h1>
          <p>What customers see, what you take on, and where you get paid.</p>
        </div>
        <button className="btn btn-primary" onClick={save} disabled={busy}>
          {busy ? "Saving…" : "Save changes"}
        </button>
      </div>

      <div className="panel">
        <h2>Verification</h2>
        <dl className="kv">
          <dt>Status</dt>
          <dd>
            <span className={`pill ${lawyer.status === "verified" ? "pill-done" : "pill-wait"}`}>
              {lawyer.status}
            </span>
          </dd>
          <dt>Bar enrolment</dt>
          <dd className="mono">{lawyer.barEnrollmentNumber || "—"}</dd>
          <dt>Bar Council</dt>
          <dd>{lawyer.barCouncilState || "—"}</dd>
          <dt>Email</dt>
          <dd>{lawyer.email}</dd>
        </dl>
        <p style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 12, marginBottom: 0 }}>
          Enrolment and email can't be changed here — contact support if they're wrong.
        </p>
      </div>

      <div className="panel">
        <h2>Details</h2>
        <Field label="Full name">
          <input className="input" value={f.name} onChange={set("name")} />
        </Field>
        <Field label="Mobile number">
          <input className="input" value={f.phone} onChange={set("phone")} />
        </Field>
        <Field label="Address">
          <textarea value={f.address} onChange={set("address")} />
        </Field>
        <div className="field-2">
          <Field label="City" hint="Changing this re-locates you for case matching.">
            <input className="input" value={f.city} onChange={set("city")} />
          </Field>
          <Field label="State">
            <input className="input" value={f.state} onChange={set("state")} />
          </Field>
        </div>
        <Field label="Years of experience">
          <input className="input" type="number" min="0" value={f.yearsExperience} onChange={set("yearsExperience")} />
        </Field>
      </div>

      <div className="panel">
        <h2>Services you take</h2>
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
      </div>

      <div className="panel">
        <h2>Workload</h2>
        <Field
          label="Most cases at once"
          hint="Once you're at this many active cases, you stop receiving new requests until one closes."
        >
          <input
            className="input"
            type="number"
            min="1"
            max="20"
            style={{ maxWidth: 120 }}
            value={f.maxActiveCases}
            onChange={set("maxActiveCases")}
          />
        </Field>
      </div>
    </>
  );
}
