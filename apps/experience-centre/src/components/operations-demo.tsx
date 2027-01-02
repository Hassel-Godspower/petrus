"use client";

import { useMemo, useState } from "react";
import { Activity, Check, ClipboardCheck, RotateCcw, ShieldCheck, UserRound, Users, X } from "lucide-react";
import {
  calculateDepartmentKpis, calculateKpis, initialDemoState, reviewTask, submitTask,
  type DemoRole, type DemoState, type DemoTask, type ReviewDecision
} from "../lib/demo-operations";

const statusLabel: Record<DemoTask["status"], string> = {
  assigned: "Assigned", submitted: "Awaiting review", returned: "Needs correction", verified: "Verified", rejected: "Rejected"
};
const statusColor: Record<DemoTask["status"], string> = {
  assigned: "#9aabc0", submitted: "#e5c27d", returned: "#f0a56c", verified: "#75c99a", rejected: "#ed8585"
};

export default function OperationsDemo() {
  const [state, setState] = useState<DemoState>(() => ({ tasks: initialDemoState.tasks.map((task) => ({ ...task, sop: { ...task.sop } })) }));
  const [role, setRole] = useState<DemoRole>("employee");
  const [selectedId, setSelectedId] = useState("T-1042");
  const [evidence, setEvidence] = useState("");
  const [employeeNote, setEmployeeNote] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [message, setMessage] = useState("");
  const selected = state.tasks.find((task) => task.id === selectedId) ?? state.tasks[0];
  const kpis = useMemo(() => calculateKpis(state.tasks), [state.tasks]);
  const departments = useMemo(() => calculateDepartmentKpis(state.tasks), [state.tasks]);
  const visibleTasks = role === "employee"
    ? state.tasks.filter((task) => task.employee === "A. Ibrahim")
    : role === "supervisor"
      ? state.tasks.filter((task) => task.supervisor === "M. Okafor" || task.supervisor === "R. Adeyemi")
      : state.tasks;

  function run(action: () => DemoState) {
    try {
      setState(action());
      setMessage("Demo record updated. Verified KPI figures have been recalculated.");
      setEvidence("");
      setEmployeeNote("");
      setReviewNote("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The action could not be completed.");
    }
  }

  function reset() {
    setState({ tasks: initialDemoState.tasks.map((task) => ({ ...task, sop: { ...task.sop } })) });
    setSelectedId("T-1042");
    setEvidence("");
    setEmployeeNote("");
    setReviewNote("");
    setMessage("The synthetic demonstration has been reset.");
  }

  return <div style={{ display: "grid", gap: 18 }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
      <div><div className="eyebrow">Interactive workflow simulation</div><h4 style={{ fontSize: 20, margin: "7px 0" }}>Workforce performance & compliance</h4><p className="muted" style={{ fontSize: 12, margin: 0 }}>Try the employee and supervisor steps. Only verified tasks count toward compliance KPIs.</p></div>
      <button className="btn-ghost" onClick={reset}><RotateCcw size={14}/> Reset demo</button>
    </div>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      {([{ id: "employee", label: "Employee", icon: UserRound }, { id: "supervisor", label: "Supervisor", icon: ShieldCheck }, { id: "manager", label: "Manager", icon: Users }] as const).map((item) => { const Icon = item.icon; return <button key={item.id} className={role === item.id ? "btn" : "btn-ghost"} onClick={() => { setRole(item.id); setMessage(""); }}><Icon size={14}/>{item.label} view</button>; })}
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 10 }}>
      {[{ label: "Verified tasks", value: kpis.verified, icon: Check }, { label: "Compliance rate", value: kpis.complianceRate + "%", icon: Activity }, { label: "Awaiting review", value: kpis.pendingReview, icon: ClipboardCheck }, { label: "First-pass approval", value: kpis.firstPassRate + "%", icon: ShieldCheck }].map((item) => { const Icon = item.icon; return <div className="panel" key={item.label} style={{ padding: 14 }}><Icon size={16} color="#d6a64b"/><div className="metric" style={{ marginTop: 9 }}>{item.value}</div><div className="muted" style={{ fontSize: 10, marginTop: 4 }}>{item.label}</div></div>; })}
    </div>
    {role === "manager" ? <div className="panel" style={{ padding: 16 }}>
      <strong style={{ fontSize: 13 }}>Department performance — verified outcomes only</strong>
      <div style={{ overflowX: "auto", marginTop: 12 }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11, textAlign: "left" }}>
        <thead><tr>{["Department", "Assigned", "Verified", "Compliance", "Returned", "Rejected"].map((heading) => <th key={heading} style={{ padding: 10, borderBottom: "1px solid #344b62", color: "#aebdd0" }}>{heading}</th>)}</tr></thead>
        <tbody>{departments.map((row) => <tr key={row.department}><td style={{ padding: 10, borderBottom: "1px solid #26394f" }}>{row.department}</td><td style={{ padding: 10, borderBottom: "1px solid #26394f" }}>{row.total}</td><td style={{ padding: 10, borderBottom: "1px solid #26394f", color: "#75c99a" }}>{row.verified}</td><td style={{ padding: 10, borderBottom: "1px solid #26394f" }}>{row.complianceRate}%</td><td style={{ padding: 10, borderBottom: "1px solid #26394f" }}>{row.returned}</td><td style={{ padding: 10, borderBottom: "1px solid #26394f" }}>{row.rejected}</td></tr>)}</tbody>
      </table></div>
      <p className="muted" style={{ fontSize: 10, lineHeight: 1.5 }}>Compliance = supervisor-verified tasks ÷ assigned tasks. Submitted, returned and rejected tasks do not count as verified.</p>
    </div> : <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,280px),1fr))", gap: 12 }}>
      <div className="panel" style={{ padding: 14 }}>
        <strong style={{ fontSize: 13 }}> {role === "employee" ? "My assigned tasks" : "Supervisor review queue"} </strong>
        <div style={{ display: "grid", gap: 8, marginTop: 12 }}>
          {visibleTasks.map((task) => <button key={task.id} onClick={() => { setSelectedId(task.id); setMessage(""); }} style={{ textAlign: "left", background: selectedId === task.id ? "#1a3047" : "#091827", color: "#f4f7fb", border: selectedId === task.id ? "1px solid #d6a64b" : "1px solid #26394f", borderRadius: 10, padding: 12, cursor: "pointer" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><strong style={{ fontSize: 11 }}>{task.id}</strong><span style={{ color: statusColor[task.status], fontSize: 10 }}>{statusLabel[task.status]}</span></div>
            <div style={{ fontSize: 12, marginTop: 7, lineHeight: 1.5 }}>{task.title}</div>
            <div className="muted" style={{ fontSize: 10, marginTop: 6 }}>{task.department} · SOP {task.sop.version}</div>
          </button>)}
        </div>
      </div>
      <div className="panel" style={{ padding: 15 }}>
        {selected ? <>
          <div className="eyebrow">{selected.id} · {selected.department}</div>
          <h5 style={{ fontSize: 16, lineHeight: 1.4, margin: "8px 0" }}>{selected.title}</h5>
          <div className="muted" style={{ fontSize: 10, lineHeight: 1.7 }}>Assigned to {selected.employee} · Due {selected.due}</div>
          <div style={{ marginTop: 13, padding: 11, background: "#091827", border: "1px solid #26394f", borderRadius: 9 }}>
            <div style={{ fontSize: 11, fontWeight: 700 }}>{selected.sop.title}</div>
            <div className="muted" style={{ fontSize: 10, marginTop: 4 }}>{selected.sop.id} · Controlled version {selected.sop.version}</div>
            <div className="muted" style={{ fontSize: 10, marginTop: 6 }}>The task retains this SOP version even if a newer procedure is published.</div>
          </div>
          {selected.evidence && <div style={{ marginTop: 12, fontSize: 11 }}><strong>Submitted evidence</strong><p className="muted" style={{ lineHeight: 1.6, margin: "5px 0" }}>{selected.evidence}</p></div>}
          {selected.supervisorNote && <div style={{ marginTop: 10, padding: 10, borderRadius: 8, background: "#263247", fontSize: 11 }}><strong>Supervisor feedback</strong><p style={{ margin: "5px 0 0", color: "#c5d1df" }}>{selected.supervisorNote}</p></div>}
          {role === "employee" && (selected.status === "assigned" || selected.status === "returned") && <>
            <label style={{ display: "block", fontSize: 11, marginTop: 13 }}>Completion record / evidence <span style={{ color: "#e5c27d" }}>*</span></label>
            <textarea value={evidence} onChange={(event) => setEvidence(event.target.value)} rows={3} placeholder="Describe the completed checks or evidence reference..." style={fieldStyle}/>
            <label style={{ display: "block", fontSize: 11, marginTop: 10 }}>Employee note (optional)</label>
            <textarea value={employeeNote} onChange={(event) => setEmployeeNote(event.target.value)} rows={2} placeholder="Add a handover note..." style={fieldStyle}/>
            <button className="btn" style={{ marginTop: 10 }} onClick={() => run(() => submitTask(state, selected.id, evidence, employeeNote))}>Submit for verification</button>
          </>}
          {role === "supervisor" && selected.status === "submitted" && <>
            <label style={{ display: "block", fontSize: 11, marginTop: 13 }}>Review note <span className="muted">(required for return/reject)</span></label>
            <textarea value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} rows={2} placeholder="Record decision rationale..." style={fieldStyle}/>
            <div style={{ display: "flex", gap: 7, flexWrap: "wrap", marginTop: 10 }}>
              <button className="btn" onClick={() => run(() => reviewTask(state, selected.id, "approve", reviewNote))}><Check size={14}/> Approve</button>
              <button className="btn-ghost" onClick={() => run(() => reviewTask(state, selected.id, "return", reviewNote))}>Return</button>
              <button className="btn-ghost" onClick={() => run(() => reviewTask(state, selected.id, "reject", reviewNote))}><X size={14}/> Reject</button>
            </div>
          </>}
          <div style={{ marginTop: 13, fontSize: 10, color: statusColor[selected.status] }}>Current state: {statusLabel[selected.status]}</div>
        </> : <p className="muted">Select a task to inspect it.</p>}
      </div>
    </div>}
    {message && <div role="status" className="panel" style={{ padding: 12, fontSize: 11, color: "#e5c27d" }}>{message}</div>}
    <div className="muted" style={{ fontSize: 10, lineHeight: 1.6 }}>Simulation only. Evidence is text-based demo data; no file is uploaded and no operational system is contacted. The workflow runs in this browser session and resets when you select Reset demo or reload the page.</div>
  </div>;
}

const fieldStyle: React.CSSProperties = { width: "100%", marginTop: 6, padding: 10, borderRadius: 8, border: "1px solid #3a526b", background: "#091827", color: "#f4f7fb", resize: "vertical", font: "inherit", fontSize: 11 };
