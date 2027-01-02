"use client";

import { useMemo, useState } from "react";
import {
  Banknote, Building2, Check, CheckCircle2, ClipboardCheck, Gauge,
  HardHat, LockKeyhole, RotateCcw, ShieldCheck, UserRound, Users, X
} from "lucide-react";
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
const roles: { id: DemoRole; label: string; description: string; icon: typeof Users }[] = [
  { id: "ceo", label: "CEO", description: "Enterprise-wide performance, strategic risks and facility status.", icon: Gauge },
  { id: "executive", label: "Executive", description: "Cross-functional operational portfolio and management exceptions.", icon: Building2 },
  { id: "department_manager", label: "Department manager", description: "Department delivery, workforce workload and outstanding approvals.", icon: Users },
  { id: "supervisor", label: "Supervisor", description: "Direct-report task execution, evidence and verification queue.", icon: ClipboardCheck },
  { id: "employee", label: "Employee", description: "Personal tasks, controlled SOPs, completion evidence and feedback.", icon: UserRound },
  { id: "hr_manager", label: "HR manager", description: "Workforce register, attendance exceptions, leave and onboarding overview.", icon: HardHat },
  { id: "hse_officer", label: "HSE officer", description: "Safety actions, permit close-out and inspection follow-up.", icon: ShieldCheck },
  { id: "finance_officer", label: "Finance officer", description: "Budget controls, expenditure approvals and finance exceptions.", icon: Banknote },
  { id: "it_admin", label: "IT administrator", description: "User access, device posture, integration health and system administration.", icon: LockKeyhole }
];

const departments = ["Field Operations", "Engineering", "HSE", "Terminal Operations", "Production"];
const facilities = [
  { name: "North Flow Station", region: "Niger Delta", status: "Operational", readiness: "98%" },
  { name: "Atlantic Offshore Platform", region: "Gulf of Guinea", status: "Operational", readiness: "96%" },
  { name: "Eastern Export Terminal", region: "Eastern corridor", status: "Operational", readiness: "94%" },
  { name: "Central Processing Plant", region: "Central operations", status: "Operational", readiness: "97%" }
];

function Metric({ label, value, detail }: { label: string; value: string | number; detail: string }) {
  return <div className="panel" style={{ padding: 14, minWidth: 0 }}><div className="muted" style={{ fontSize: 10 }}>{label}</div><div className="metric" style={{ marginTop: 8 }}>{value}</div><div className="muted" style={{ fontSize: 10, lineHeight: 1.4, marginTop: 5 }}>{detail}</div></div>;
}

function PanelTitle({ eyebrow, title, detail }: { eyebrow: string; title: string; detail: string }) {
  return <div style={{ marginBottom: 15 }}><div className="eyebrow">{eyebrow}</div><h5 style={{ fontSize: 16, margin: "7px 0" }}>{title}</h5><p className="muted" style={{ fontSize: 11, lineHeight: 1.55, margin: 0 }}>{detail}</p></div>;
}

function Table({ rows }: { rows: { name: string; value: string; status: string }[] }) {
  return <div className="role-table-wrap"><table className="role-table"><thead><tr><th>Area</th><th>Position</th><th>Status</th></tr></thead><tbody>{rows.map((row) => <tr key={row.name}><td>{row.name}</td><td>{row.value}</td><td>{row.status}</td></tr>)}</tbody></table></div>;
}

export default function OperationsDemo() {
  const [state, setState] = useState<DemoState>(() => ({ tasks: initialDemoState.tasks.map((task) => ({ ...task, sop: { ...task.sop } })) }));
  const [role, setRole] = useState<DemoRole>("ceo");
  const [selectedId, setSelectedId] = useState("T-1042");
  const [evidence, setEvidence] = useState("");
  const [employeeNote, setEmployeeNote] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [message, setMessage] = useState("");
  const kpis = useMemo(() => calculateKpis(state.tasks), [state.tasks]);
  const departmentKpis = useMemo(() => calculateDepartmentKpis(state.tasks), [state.tasks]);
  const selectedRole = roles.find((item) => item.id === role)!;
  const visibleTasks = role === "employee"
    ? state.tasks.filter((task) => task.employee === "A. Ibrahim")
    : role === "supervisor"
      ? state.tasks.filter((task) => task.supervisor === "M. Okafor" || task.supervisor === "R. Adeyemi")
      : role === "department_manager"
        ? state.tasks.filter((task) => task.department === "Engineering")
        : role === "hse_officer"
          ? state.tasks.filter((task) => task.department === "HSE")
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

  const managerView = role === "department_manager";

  return <div className="operations-demo">
    <div className="operations-heading">
      <div><div className="eyebrow">Role-based institutional preview</div><h4 style={{ fontSize: 20, margin: "7px 0" }}>See PETRUS through every role</h4><p className="muted" style={{ fontSize: 12, lineHeight: 1.55, margin: 0 }}>Switch roles to preview how the same institution presents different dashboards, menus, responsibilities and access boundaries.</p></div>
      <button className="btn-ghost" onClick={reset}><RotateCcw size={14}/> Reset demo</button>
    </div>

    <div className="role-picker" role="group" aria-label="Preview a staff role">
      {roles.map((item) => { const Icon = item.icon; return <button key={item.id} className={role === item.id ? "role-option active" : "role-option"} aria-pressed={role === item.id} onClick={() => { setRole(item.id); setMessage(""); }}><Icon size={15}/><span>{item.label}</span></button>; })}
    </div>

    <div className="role-context"><div><div className="eyebrow">Currently previewing</div><strong>{selectedRole.label} workspace</strong><p className="muted">{selectedRole.description}</p></div><span className="pill">SIMULATED PERMISSIONS</span></div>

    <div className="role-kpis">
      {[{ label: "Verified tasks", value: kpis.verified, icon: Check }, { label: "Compliance rate", value: kpis.complianceRate + "%", icon: Activity }, { label: "Awaiting review", value: kpis.pendingReview, icon: ClipboardCheck }, { label: "First-pass approval", value: kpis.firstPassRate + "%", icon: ShieldCheck }].map((item) => { const Icon = item.icon; return <div className="panel" key={item.label} style={{ padding: 14, minWidth: 0 }}><Icon size={16} color="#d6a64b"/><div className="metric" style={{ marginTop: 8 }}>{item.value}</div><div className="muted" style={{ fontSize: 10, marginTop: 5 }}>{item.label}</div></div>; })}
    </div>

    {role === "ceo" && <div className="role-grid">
      <div className="panel role-card"><PanelTitle eyebrow="Enterprise command" title="Strategic operating picture" detail="Consolidated indicators across the fictional institution."/><div className="role-stat-grid"><Metric label="Workforce" value="1,284" detail="Across all facilities"/><Metric label="Facilities online" value="12 / 12" detail="No reported outage"/><Metric label="SOP compliance" value={kpis.complianceRate + "%"} detail="Verified task outcomes"/><Metric label="Open executive risks" value="03" detail="Illustrative exceptions"/></div></div>
      <div className="panel role-card"><PanelTitle eyebrow="CEO attention" title="Management exceptions" detail="Items surfaced for executive decision and oversight."/><Table rows={[{name:"Offshore maintenance backlog",value:"Atlantic Platform",status:"Attention"},{name:"Export terminal readiness",value:"Eastern Terminal",status:"On track"},{name:"Workforce compliance",value:kpis.complianceRate+"%",status:"Monitor"}]}/></div>
      <div className="panel role-card role-wide"><PanelTitle eyebrow="Asset portfolio" title="Facility performance" detail="High-level facility status without exposing employee-level task details by default."/><FacilityList/></div>
    </div>}

    {role === "executive" && <div className="role-grid">
      <div className="panel role-card role-wide"><PanelTitle eyebrow="Executive portfolio" title="Cross-functional performance" detail="Operational delivery and unresolved management exceptions across business units."/><div className="role-stat-grid"><Metric label="Verified work" value={kpis.verified} detail="Supervisor-approved"/><Metric label="Pending review" value={kpis.pendingReview} detail="Supervisor queues"/><Metric label="Returned work" value={kpis.returned} detail="Correction required"/><Metric label="Rejected work" value={kpis.rejected} detail="Management follow-up"/></div></div>
      <div className="panel role-card role-wide"><PanelTitle eyebrow="Business units" title="Department scorecard" detail="Department heads see their assigned remit; executive view consolidates all departments."/><DepartmentTable rows={departmentKpis}/></div>
    </div>}

    {managerView && <div className="role-grid">
      <div className="panel role-card role-wide"><PanelTitle eyebrow="Engineering department" title="Department delivery" detail="A department manager sees workload and outcomes within their own department."/><DepartmentTable rows={departmentKpis.filter((item) => item.department === "Engineering")}/></div>
      <div className="panel role-card"><PanelTitle eyebrow="Team workload" title="Department task list" detail="Only Engineering work items are shown in this manager preview."/><TaskList tasks={visibleTasks}/></div>
      <div className="panel role-card"><PanelTitle eyebrow="Manager actions" title="Management responsibilities" detail="Typical manager workspace actions shown as a preview of the role boundary."/><ActionList items={["Review team workload and overdue tasks","Assign or reassign department work","Review department SOP compliance","Escalate resource and operational blockers"]}/></div>
    </div>}

    {role === "supervisor" && <div className="role-grid">
      <div className="panel role-card role-wide"><PanelTitle eyebrow="Supervisor workbench" title="Team execution and verification" detail="Supervisors see assigned direct reports and can review submitted evidence."/><TaskWorkspace tasks={visibleTasks} role="supervisor" selectedId={selectedId} setSelectedId={setSelectedId} evidence={evidence} setEvidence={setEvidence} employeeNote={employeeNote} setEmployeeNote={setEmployeeNote} reviewNote={reviewNote} setReviewNote={setReviewNote} run={run} state={state}/></div>
    </div>}

    {role === "employee" && <div className="role-grid">
      <div className="panel role-card role-wide"><PanelTitle eyebrow="My workspace" title="My assigned work and SOPs" detail="Employees see their own assignments, due times, exact SOP versions, submission evidence and supervisor feedback."/><TaskWorkspace tasks={visibleTasks} role="employee" selectedId={selectedId} setSelectedId={setSelectedId} evidence={evidence} setEvidence={setEvidence} employeeNote={employeeNote} setEmployeeNote={setEmployeeNote} reviewNote={reviewNote} setReviewNote={setReviewNote} run={run} state={state}/></div>
    </div>}

    {role === "hr_manager" && <div className="role-grid">
      <div className="panel role-card"><PanelTitle eyebrow="People operations" title="Workforce overview" detail="Illustrative employee lifecycle and attendance management surface."/><div className="role-stat-grid"><Metric label="Active employees" value="1,284" detail="Fictional register"/><Metric label="Present today" value="1,196" detail="93.1% attendance"/><Metric label="Leave requests" value="18" detail="Awaiting decision"/><Metric label="Onboarding" value="12" detail="New starters"/></div></div>
      <div className="panel role-card"><PanelTitle eyebrow="HR actions" title="Workforce administration" detail="HR visibility is distinct from operational approvals."/><ActionList items={["Employee records and organisational changes","Attendance exceptions and shift patterns","Leave and absence approvals","Onboarding and policy acknowledgements"]}/></div>
      <div className="panel role-card role-wide"><PanelTitle eyebrow="Workforce exceptions" title="Items requiring HR follow-up" detail="Synthetic summary of workforce administration queues."/><Table rows={[{name:"Attendance exceptions",value:"14 employees",status:"Review"},{name:"Leave approvals",value:"18 requests",status:"Pending"},{name:"Onboarding documents",value:"12 employees",status:"In progress"}]}/></div>
    </div>}

    {role === "hse_officer" && <div className="role-grid">
      <div className="panel role-card"><PanelTitle eyebrow="Safety operations" title="HSE overview" detail="Safety compliance and action follow-up across the sample facilities."/><div className="role-stat-grid"><Metric label="Open safety actions" value="07" detail="Illustrative register"/><Metric label="Permit close-outs" value="24" detail="This shift"/><Metric label="Inspections due" value="05" detail="Awaiting completion"/><Metric label="Verified HSE tasks" value={visibleTasks.filter(t=>t.status==="verified").length} detail="Supervisor approved"/></div></div>
      <div className="panel role-card"><PanelTitle eyebrow="HSE work queue" title="Safety tasks" detail="HSE officers can inspect task evidence and follow-up actions."/><TaskList tasks={visibleTasks}/></div>
      <div className="panel role-card role-wide"><PanelTitle eyebrow="Safety controls" title="HSE responsibilities" detail="The production product must integrate with the institution's approved safety and permit processes."/><ActionList items={["Review permit-to-work documentation","Track hazard and incident actions","Schedule inspections and toolbox talks","Escalate overdue corrective actions"]}/></div>
    </div>}

    {role === "finance_officer" && <div className="role-grid">
      <div className="panel role-card"><PanelTitle eyebrow="Financial control" title="Finance operations" detail="Illustrative finance and administrative approvals surface."/><div className="role-stat-grid"><Metric label="Budget utilisation" value="72%" detail="Illustrative fiscal period"/><Metric label="Payment approvals" value="09" detail="Awaiting review"/><Metric label="Purchase requests" value="16" detail="In workflow"/><Metric label="Exceptions" value="02" detail="Require escalation"/></div></div>
      <div className="panel role-card"><PanelTitle eyebrow="Approval queue" title="Finance exceptions" detail="Finance role visibility is limited to finance workflows and authorised cost centres."/><Table rows={[{name:"Vendor payment batch",value:"₦18.4m",status:"Pending"},{name:"Maintenance purchase request",value:"₦4.2m",status:"Review"},{name:"Cost-centre reconciliation",value:"Central Ops",status:"On track"}]}/></div>
    </div>}

    {role === "it_admin" && <div className="role-grid">
      <div className="panel role-card"><PanelTitle eyebrow="Platform administration" title="System health" detail="Institutional IT administration and access operations."/><div className="role-stat-grid"><Metric label="Active users" value="1,284" detail="Directory snapshot"/><Metric label="Registered devices" value="1,102" detail="Fictional register"/><Metric label="Integration health" value="98.7%" detail="Illustrative availability"/><Metric label="Access exceptions" value="03" detail="Require review"/></div></div>
      <div className="panel role-card"><PanelTitle eyebrow="IT administration" title="Identity and device controls" detail="Administration does not automatically grant operational approval authority."/><ActionList items={["Manage users, groups and access roles","Review registered devices and sessions","Monitor integration and service status","Review security and audit events"]}/></div>
      <div className="panel role-card role-wide"><PanelTitle eyebrow="Access posture" title="System control register" detail="Sample system controls and operational status."/><Table rows={[{name:"Identity provider",value:"Customer OIDC",status:"Configured (demo)"},{name:"Portal sessions",value:"HttpOnly sessions",status:"Active (demo)"},{name:"Database backups",value:"Customer-controlled",status:"Policy managed"}]}/></div>
    </div>}

    {message && <div role="status" className="panel role-message">{message}</div>}
    <div className="muted" style={{fontSize:10,lineHeight:1.6}}>This is a role-preview simulation, not a live permissions test. Screens and sample values are illustrative; actual access is enforced by customer-configured PETRUS roles and API authorization on the customer's server.</div>
  </div>;
}

function FacilityList() {
  return <div className="facility-list">{facilities.map((facility) => <div key={facility.name}><div><strong>{facility.name}</strong><small>{facility.region}</small></div><span>{facility.status} · {facility.readiness}</span></div>)}</div>;
}

function DepartmentTable({ rows }: { rows: ReturnType<typeof calculateDepartmentKpis> }) {
  return <div className="role-table-wrap"><table className="role-table"><thead><tr><th>Department</th><th>Assigned</th><th>Verified</th><th>Compliance</th><th>Pending</th></tr></thead><tbody>{rows.map((row) => <tr key={row.department}><td>{row.department}</td><td>{row.total}</td><td>{row.verified}</td><td>{row.complianceRate}%</td><td>{row.pendingReview}</td></tr>)}</tbody></table></div>;
}

function TaskList({ tasks }: { tasks: DemoTask[] }) {
  return <div className="task-list">{tasks.map((task) => <div key={task.id}><div><strong>{task.title}</strong><small>{task.id} · {task.employee} · SOP {task.sop.version}</small></div><span style={{color:statusColor[task.status]}}>{statusLabel[task.status]}</span></div>)}</div>;
}

function ActionList({ items }: { items: string[] }) {
  return <ul className="action-list">{items.map((item) => <li key={item}><CheckCircle2 size={14}/>{item}</li>)}</ul>;
}

function TaskWorkspace({ tasks, role, selected, selectedId, setSelectedId, evidence, setEvidence, employeeNote, setEmployeeNote, reviewNote, setReviewNote, run, state }: {
  tasks: DemoTask[]; role: "employee" | "supervisor"; selectedId: string;
  setSelectedId: (id: string) => void; evidence: string; setEvidence: (value: string) => void;
  employeeNote: string; setEmployeeNote: (value: string) => void; reviewNote: string;
  setReviewNote: (value: string) => void; run: (action: () => DemoState) => void; state: DemoState;
}) {
  const visibleSelected = tasks.find((task) => task.id === selectedId) ?? tasks[0];
  if (!visibleSelected) return <p className="muted">No tasks in this role's sample queue.</p>;
  return <div className="task-workspace">
    <div className="task-list">{tasks.map((task) => <button key={task.id} className={visibleSelected.id===task.id?"task-select active":"task-select"} onClick={()=>setSelectedId(task.id)}><strong>{task.id}</strong><span style={{color:statusColor[task.status]}}>{statusLabel[task.status]}</span><small>{task.title} · SOP {task.sop.version}</small></button>)}</div>
    <div className="task-detail">
      <div className="eyebrow">{visibleSelected.id} · {visibleSelected.department}</div>
      <h6>{visibleSelected.title}</h6>
      <p className="muted">Assigned to {visibleSelected.employee} · Due {visibleSelected.due}</p>
      <div className="sop-card"><strong>{visibleSelected.sop.title}</strong><small>{visibleSelected.sop.id} · Controlled version {visibleSelected.sop.version}</small><p>The assigned task retains this exact SOP version.</p></div>
      {visibleSelected.evidence&&<div className="evidence-card"><strong>Employee evidence</strong><p>{visibleSelected.evidence}</p></div>}
      {visibleSelected.supervisorNote&&<div className="evidence-card"><strong>Supervisor feedback</strong><p>{visibleSelected.supervisorNote}</p></div>}
      {role==="employee"&&(visibleSelected.status==="assigned"||visibleSelected.status==="returned")&&<div className="task-form"><label>Completion evidence / work record<textarea value={evidence} onChange={event=>setEvidence(event.target.value)} rows={3} placeholder="Record checks completed, readings and evidence references."/></label><label>Employee note (optional)<textarea value={employeeNote} onChange={event=>setEmployeeNote(event.target.value)} rows={2} placeholder="Add a handover note."/></label><button className="btn" onClick={()=>run(()=>submitTask(state,visibleSelected.id,evidence,employeeNote))}>Submit for supervisor review</button></div>}
      {role==="supervisor"&&visibleSelected.status==="submitted"&&<div className="task-form"><label>Supervisor review note<textarea value={reviewNote} onChange={event=>setReviewNote(event.target.value)} rows={2} placeholder="Explain return or rejection rationale."/></label><div className="task-actions"><button className="btn" onClick={()=>run(()=>reviewTask(state,visibleSelected.id,"approve",reviewNote))}><Check size={14}/> Approve</button><button className="btn-ghost" onClick={()=>run(()=>reviewTask(state,visibleSelected.id,"return",reviewNote))}>Return</button><button className="btn-ghost" onClick={()=>run(()=>reviewTask(state,visibleSelected.id,"reject",reviewNote))}><X size={14}/> Reject</button></div></div>}
    </div>
  </div>;
}
