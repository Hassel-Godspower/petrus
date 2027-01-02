"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";

type Company = { id: string; name: string };
type Workflow = {
  id: string; company_id: string; key: string; name: string; description: string | null;
  version: string; status: string; engine: string; definition: Record<string, unknown>;
};

const starterDefinition = {
  schemaVersion: "1.0.0",
  trigger: { type: "manual" },
  steps: [
    { id: "submit-task", name: "Employee completes task", kind: "task", assignment: { roleCode: "employee" }, evidenceRequirements: [], kpiEvents: ["task_submitted"] },
    { id: "supervisor-review", name: "Supervisor verifies outcome", kind: "approval", approvalRoleCode: "supervisor", evidenceRequirements: ["Supervisor verification note"], kpiEvents: ["task_verified", "sop_compliance_verified"] }
  ],
  transitions: [{ from: "submit-task", to: "supervisor-review" }]
};

export default function WorkflowsPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [name, setName] = useState("Daily Operations Checklist");
  const [key, setKey] = useState("daily-operations-checklist");
  const [description, setDescription] = useState("Employee task execution followed by supervisor verification.");
  const [definitionText, setDefinitionText] = useState(JSON.stringify(starterDefinition, null, 2));
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/companies").then(async r => {
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Unable to load institutions");
      setCompanies(d.companies || []);
      if (d.companies?.length === 1) setCompanyId(d.companies[0].id);
    }).catch(e => setError(e.message));
  }, []);

  async function load() {
    if (!companyId) { setWorkflows([]); return; }
    const response = await fetch(`/api/workflow-definitions?companyId=${encodeURIComponent(companyId)}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Unable to load workflows");
    setWorkflows(data.workflows || []);
  }

  useEffect(() => { load().catch(e => setError(e.message)); }, [companyId]);

  async function createDraft(event: FormEvent) {
    event.preventDefault(); setError(""); setMessage(""); setBusy(true);
    try {
      let definition: unknown;
      try { definition = JSON.parse(definitionText); } catch { throw new Error("Workflow definition must be valid JSON."); }
      const response = await fetch("/api/workflow-definitions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId, key, name, description, version: "1.0.0", definition })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create workflow");
      setMessage("Draft saved. Review the definition and publish when it is ready.");
      await load();
    } catch (e: any) { setError(e.message || "Save failed"); }
    finally { setBusy(false); }
  }

  async function publish(id: string) {
    setError(""); setMessage(""); setBusy(true);
    try {
      const response = await fetch(`/api/workflow-definitions/${id}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "publish" })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Publish failed");
      setMessage("Workflow version published. Execution is not started by this action.");
      await load();
    } catch (e: any) { setError(e.message || "Publish failed"); }
    finally { setBusy(false); }
  }

  const grouped = useMemo(() => workflows.reduce<Record<string, Workflow[]>>((acc, item) => {
    (acc[item.key] ||= []).push(item); return acc;
  }, {}), [workflows]);

  return <main style={{ maxWidth: 1120, margin: "0 auto", padding: "32px 22px" }}>
    <Link href="/" style={{ color: "#9aabc0" }}>← PETRUS Home</Link>
    <header style={{ margin: "28px 0" }}>
      <small style={{ color: "#d6a64b", letterSpacing: 2 }}>PROCESS DESIGN & GOVERNANCE</small>
      <h1 style={{ fontSize: 34, margin: "8px 0" }}>Workflow Studio</h1>
      <p style={{ color: "#9aabc0", maxWidth: 760 }}>Create validated, company-scoped workflow definitions. Published versions are immutable. Temporal remains the execution runtime; publishing a definition does not start a workflow.</p>
    </header>

    <section className="panel" style={{ padding: 20, marginBottom: 20 }}>
      <label style={labelStyle}>Institution
        <select value={companyId} onChange={e => setCompanyId(e.target.value)} style={fieldStyle}>
          <option value="">Select institution…</option>
          {companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
    </section>

    {error && <p role="alert" style={{ color: "#fca5a5", background: "#2a1212", padding: 12, borderRadius: 8 }}>{error}</p>}
    {message && <p role="status" style={{ color: "#86efac" }}>{message}</p>}

    <section className="panel" style={{ padding: 22, marginBottom: 22 }}>
      <h2 style={{ marginTop: 0 }}>Create workflow draft</h2>
      <form onSubmit={createDraft} style={{ display: "grid", gap: 14 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12 }}>
          <label style={labelStyle}>Workflow name<input required value={name} onChange={e => setName(e.target.value)} style={fieldStyle}/></label>
          <label style={labelStyle}>Workflow key<input required value={key} onChange={e => setKey(e.target.value)} style={fieldStyle}/></label>
        </div>
        <label style={labelStyle}>Description<input value={description} onChange={e => setDescription(e.target.value)} style={fieldStyle}/></label>
        <label style={labelStyle}>Definition JSON<textarea required rows={18} spellCheck={false} value={definitionText} onChange={e => setDefinitionText(e.target.value)} style={{ ...fieldStyle, fontFamily: "monospace", resize: "vertical" }}/></label>
        <div><button disabled={!companyId || busy} className="btn" type="submit">{busy ? "Saving…" : "Save workflow draft"}</button></div>
      </form>
    </section>

    <section className="panel" style={{ padding: 22 }}>
      <h2 style={{ marginTop: 0 }}>Saved workflow versions</h2>
      {!companyId ? <p style={{ color: "#9aabc0" }}>Select an institution to view its workflows.</p> : workflows.length === 0 ? <p style={{ color: "#9aabc0" }}>No workflow definitions saved yet.</p> :
        Object.entries(grouped).map(([workflowKey, versions]) => <div key={workflowKey} style={{ borderTop: "1px solid #23364b", padding: "14px 0" }}>
          <strong>{workflowKey}</strong>
          {versions.map(item => <div key={item.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", padding: "10px 0" }}>
            <div><div>{item.name} · v{item.version}</div><small style={{ color: "#9aabc0" }}>{item.status} · engine: {item.engine}</small></div>
            {item.status === "draft" && <button type="button" className="btn" disabled={busy} onClick={() => publish(item.id)}>Publish version</button>}
          </div>)}
        </div>)}
    </section>
    <p style={{ color: "#879bb1", fontSize: 12, marginTop: 18 }}>SOP references, employee task declarations, supervisor approvals, evidence requirements and KPI event hooks can be represented in the definition. Actual SOP execution, verification records, KPI calculation and Temporal definition-to-runtime mapping are future implementation work.</p>
  </main>;
}

const labelStyle: React.CSSProperties = { display: "grid", gap: 6, color: "#9aabc0", fontSize: 13 };
const fieldStyle: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: "11px 12px", borderRadius: 8, border: "1px solid #30445b", background: "#0a1520", color: "#e8eef6", fontSize: 14 };
