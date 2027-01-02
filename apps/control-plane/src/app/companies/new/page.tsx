"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type AccessMode = "local" | "gateway" | "custom_domain";
type ApplicationResult = {
  staffPortalUrl: string;
  downloadConfigUrl: string;
  publicBaseUrl?: string;
  gatewaySlug?: string | null;
};

const moduleOptions = [
  { key: "enterprise_core", label: "Enterprise Core", detail: "Institution settings, structure and administration." },
  { key: "workforce", label: "Workforce & Attendance", detail: "Employee directory, workforce records and attendance." },
  { key: "documents", label: "Documents & Evidence", detail: "Controlled document and evidence foundation." },
  { key: "workflow", label: "Workflow & Approvals", detail: "Approval and workflow foundation." },
  { key: "complaints", label: "Complaints & Cases", detail: "Planned capability; selecting it records the intended module." },
];

const steps = ["Institution", "Access & modules", "Review & create"];

export default function NewCompanyPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [legalName, setLegalName] = useState("");
  const [country, setCountry] = useState("Nigeria");
  const [operatingModel, setOperatingModel] = useState("integrated");
  const [facilityName, setFacilityName] = useState("Head Office");
  const [facilityCode, setFacilityCode] = useState("HQ");
  const [accessMode, setAccessMode] = useState<AccessMode>("local");
  const [publicBaseUrl, setPublicBaseUrl] = useState("");
  const [customDomain, setCustomDomain] = useState("");
  const [selected, setSelected] = useState<string[]>(["enterprise_core", "workforce", "documents", "workflow"]);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<ApplicationResult | null>(null);
  const [copied, setCopied] = useState(false);

  function validateStep(current: number): string[] {
    const issues: string[] = [];
    if (current === 0) {
      if (name.trim().length < 2) issues.push("Enter an institution name with at least 2 characters.");
      if (country.trim().length < 2) issues.push("Enter the institution's country.");
      if (facilityName.trim().length < 2) issues.push("Enter the primary facility name.");
      if (facilityCode.trim().length < 2) issues.push("Enter a facility code with at least 2 characters.");
      if (!/^[A-Za-z0-9_-]+$/.test(facilityCode.trim())) issues.push("Facility code can contain letters, numbers, hyphens and underscores only.");
    }
    if (current === 1) {
      if (publicBaseUrl.trim()) {
        try { new URL(publicBaseUrl.trim()); } catch { issues.push("Enter a complete public base URL, including https://, or leave it blank."); }
      }
      if (accessMode === "custom_domain" && !customDomain.trim()) issues.push("Enter the customer domain or choose another access mode.");
      if (selected.length === 0) issues.push("Select at least one application module.");
    }
    return issues;
  }

  function next() {
    const issues = validateStep(step);
    setFieldErrors(issues);
    setError("");
    if (issues.length) return;
    setStep((s) => Math.min(2, s + 1));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const issues = [...validateStep(0), ...validateStep(1)];
    setFieldErrors(issues);
    setError("");
    if (issues.length) { setStep(issues.some(x => x.includes("institution") || x.includes("facility")) ? 0 : 1); return; }

    setBusy(true);
    setCreated(null);
    try {
      const response = await fetch("/api/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(), legalName: legalName.trim(), country: country.trim(), operatingModel,
          facilities: [{ name: facilityName.trim(), code: facilityCode.trim(), type: "corporate_office", country: country.trim() }],
          departments: [{ name: "Administration", code: "ADMIN" }],
          modules: selected, accessMode, publicBaseUrl: publicBaseUrl.trim(), customDomain: customDomain.trim(),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const details = data?.details?.fieldErrors
          ? Object.entries(data.details.fieldErrors).flatMap(([field, messages]) => (messages as string[]).map(message => `${field}: ${message}`))
          : [];
        setFieldErrors(details);
        throw new Error(data?.error || `PETRUS could not create the application (HTTP ${response.status}). Check the entries and try again.`);
      }
      if (!data?.application?.staffPortalUrl || !data?.application?.downloadConfigUrl) {
        throw new Error("PETRUS returned an incomplete provisioning response. Do not repeat the request yet; check the Company environments list first.");
      }
      setCreated(data.application);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Application creation failed. Check the server status and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function copyPortal() {
    if (!created?.staffPortalUrl) return;
    try {
      await navigator.clipboard.writeText(created.staffPortalUrl);
      setCopied(true);
    } catch {
      setError("Clipboard access was blocked. Select and copy the employee portal link manually.");
    }
  }

  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: "36px 22px", color: "#e8eef6" }}>
      <Link href="/companies" style={{ color: "#9aabc0" }}>← Company environments</Link>
      <div style={{ marginTop: 28 }}>
        <div style={{ color: "#d6a64b", fontSize: 11, letterSpacing: 2 }}>PETRUS INSTALLER · APPLICATION PROVISIONING</div>
        <h1 style={{ fontSize: 34, marginBottom: 8 }}>Create institutional application</h1>
        <p style={{ color: "#9aabc0", lineHeight: 1.6 }}>Complete the institution setup, review the configuration, then provision its employee portal.</p>
      </div>

      <div aria-label="Setup progress" style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 8, margin: "24px 0" }}>
        {steps.map((label, index) => (
          <div key={label} style={{ borderTop: index <= step ? "3px solid #d6a64b" : "3px solid #30445b", paddingTop: 10, color: index === step ? "#f3d18b" : "#9aabc0", fontSize: 13 }}>
            <strong>{index + 1}. {label}</strong>
          </div>
        ))}
      </div>

      <form onSubmit={submit} className="panel" style={{ padding: 24 }}>
        {step === 0 && <>
          <h2>Institution details</h2>
          <p style={{ color: "#9aabc0" }}>These details identify the organisation and establish its first operating location.</p>
          <Field label="Institution / company name"><input className="field" required maxLength={120} value={name} onChange={e => setName(e.target.value)} placeholder="Example Energy Limited" /></Field>
          <Field label="Registered legal name (optional)"><input className="field" maxLength={180} value={legalName} onChange={e => setLegalName(e.target.value)} /></Field>
          <Field label="Country"><input className="field" required value={country} onChange={e => setCountry(e.target.value)} /></Field>
          <Field label="Operating model">
            <select className="field" value={operatingModel} onChange={e => setOperatingModel(e.target.value)}>
              <option value="upstream">Upstream</option><option value="midstream">Midstream</option><option value="downstream">Downstream</option><option value="integrated">Integrated</option>
            </select>
          </Field>
          <h3 style={{ marginTop: 24 }}>Primary facility</h3>
          <Field label="Facility name"><input className="field" required value={facilityName} onChange={e => setFacilityName(e.target.value)} /></Field>
          <Field label="Facility code"><input className="field" required maxLength={24} value={facilityCode} onChange={e => setFacilityCode(e.target.value)} /></Field>
        </>}

        {step === 1 && <>
          <h2>Employee access</h2>
          <p style={{ color: "#9aabc0" }}>Choose how staff will reach this customer-owned PETRUS installation. Local mode does not require a gateway service.</p>
          <Field label="Access mode">
            <select className="field" value={accessMode} onChange={e => setAccessMode(e.target.value as AccessMode)}>
              <option value="local">Local / customer server</option><option value="gateway">Optional managed gateway</option><option value="custom_domain">Customer-managed domain</option>
            </select>
          </Field>
          <Field label="Public base URL (optional)">
            <input className="field" value={publicBaseUrl} onChange={e => setPublicBaseUrl(e.target.value)} placeholder="https://operations.example.com" />
          </Field>
          {accessMode === "custom_domain" && <Field label="Customer domain">
            <input className="field" required value={customDomain} onChange={e => setCustomDomain(e.target.value)} placeholder="operations.example.com" />
          </Field>}
          {accessMode === "gateway" && <p style={{ background: "#2a2415", border: "1px solid #665027", borderRadius: 8, padding: 12, color: "#d8c9a7" }}>Gateway naming is prepared during provisioning. DNS, TLS, tunnel and origin routing still require separate operator configuration and verification.</p>}
          {accessMode === "local" && <p style={{ background: "#10271f", border: "1px solid #24533e", borderRadius: 8, padding: 12, color: "#b7c9c0" }}>Local mode runs without a HighValue gateway. The employee portal uses the customer server's configured base URL.</p>}
          <h2 style={{ marginTop: 26 }}>Initial modules</h2>
          <p style={{ color: "#9aabc0" }}>Select the capabilities to register for this institution. Modules marked planned are recorded as planned, not represented as operational.</p>
          <div style={{ display: "grid", gap: 12 }}>
            {moduleOptions.map(module => <label key={module.key} style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: 12, border: "1px solid #30445b", borderRadius: 9 }}>
              <input type="checkbox" checked={selected.includes(module.key)} onChange={e => setSelected(s => e.target.checked ? [...s, module.key] : s.filter(x => x !== module.key))} style={{ marginTop: 4 }} />
              <span><strong>{module.label}</strong><span style={{ display: "block", color: "#9aabc0", fontSize: 12, marginTop: 3 }}>{module.detail}</span></span>
            </label>)}
          </div>
        </>}

        {step === 2 && <>
          <h2>Review application configuration</h2>
          <p style={{ color: "#9aabc0" }}>Check these details before provisioning. The CREATE APPLICATION action creates the institution records and employee portal in this PETRUS installation.</p>
          <Review title="Institution" rows={[["Name", name], ["Legal name", legalName || "Not provided"], ["Country", country], ["Operating model", operatingModel], ["Primary facility", `${facilityName} (${facilityCode})`]]} />
          <Review title="Access" rows={[["Mode", accessMode], ["Public base URL", publicBaseUrl || "Use customer installation configuration"], ...(accessMode === "custom_domain" ? [["Customer domain", customDomain]] : [])]} />
          <Review title="Modules" rows={selected.map(key => [key.replace(/_/g, " "), moduleOptions.find(m => m.key === key)?.detail || "Module"]) } />
          <p style={{ color: "#9aabc0", fontSize: 12, marginTop: 18 }}>Provisioning is a database transaction. If it fails, PETRUS will report an error; check Company environments before retrying if the connection drops during submission.</p>
        </>}

        {fieldErrors.length > 0 && <div role="alert" style={{ marginTop: 18, padding: 14, borderRadius: 8, border: "1px solid #854545", background: "#321d22", color: "#ffc4c4" }}>
          <strong>Please correct the following:</strong><ul>{fieldErrors.map((item, i) => <li key={i}>{item}</li>)}</ul>
        </div>}
        {error && <p role="alert" style={{ color: "#fca5a5", marginTop: 16 }}>{error}</p>}

        {!created && <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginTop: 28, flexWrap: "wrap" }}>
          <button type="button" className="btn" disabled={busy || step === 0} onClick={() => { setFieldErrors([]); setError(""); setStep(s => Math.max(0, s - 1)); }} style={{ padding: "12px 20px", opacity: step === 0 ? .5 : 1 }}>Back</button>
          {step < 2
            ? <button type="button" className="btn" onClick={next} style={{ padding: "12px 24px" }}>Continue</button>
            : <button type="submit" disabled={busy} className="btn" style={{ padding: "14px 24px", minWidth: 220 }}>{busy ? "Provisioning application…" : "CREATE APPLICATION"}</button>}
        </div>}
      </form>

      {created && <section className="panel" style={{ padding: 24, marginTop: 20 }} aria-live="polite">
        <div style={{ color: "#86efac", fontSize: 11, letterSpacing: 2 }}>APPLICATION CREATED</div>
        <h2>Institution provisioned successfully</h2>
        <p style={{ color: "#9aabc0" }}>PETRUS has created the institution configuration and generated its staff portal entry point.</p>
        <Field label="Employee portal URL">
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input className="field" readOnly value={created.staffPortalUrl} style={{ flex: "1 1 300px" }} />
            <button type="button" className="btn" onClick={copyPortal}>{copied ? "Copied" : "Copy link"}</button>
          </div>
        </Field>
        <p><a href={created.staffPortalUrl} target="_blank" rel="noreferrer" style={{ color: "#d6a64b" }}>Open employee portal ↗</a></p>
        <p><a href={created.downloadConfigUrl} style={{ color: "#d6a64b" }}>Download application configuration</a></p>
        <p style={{ color: "#9aabc0", fontSize: 12 }}>The portal URL is generated from the saved access configuration. For gateway or customer-domain modes, complete and verify DNS, TLS and routing before distributing the link.</p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 18 }}>
          <Link className="btn" href="/companies">View company environments</Link>
          <button type="button" className="btn" onClick={() => router.push("/workforce")}>Open workforce</button>
        </div>
      </section>}
    </main>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="label" style={{ display: "block", marginTop: 16 }}>{label}{children}</label>;
}

function Review({ title, rows }: { title: string; rows: string[][] }) {
  return <section style={{ border: "1px solid #30445b", borderRadius: 9, padding: 16, marginTop: 16 }}>
    <h3 style={{ marginTop: 0 }}>{title}</h3>
    <dl style={{ display: "grid", gridTemplateColumns: "minmax(110px, 180px) 1fr", gap: "10px 14px", margin: 0 }}>
      {rows.map(([key, value]) => <div key={key} style={{ display: "contents" }}><dt style={{ color: "#9aabc0" }}>{key}</dt><dd style={{ margin: 0, overflowWrap: "anywhere" }}>{value}</dd></div>)}
    </dl>
  </section>;
}
