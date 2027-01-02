export type DemoRole = "ceo" | "executive" | "department_manager" | "supervisor" | "employee" | "hr_manager" | "hse_officer" | "finance_officer" | "it_admin";
export type TaskStatus = "assigned" | "submitted" | "returned" | "verified" | "rejected";
export type ReviewDecision = "approve" | "return" | "reject";

export type DemoTask = {
  id: string;
  title: string;
  department: string;
  employee: string;
  supervisor: string;
  due: string;
  sop: { id: string; title: string; version: string };
  status: TaskStatus;
  evidence?: string;
  employeeNote?: string;
  supervisorNote?: string;
  firstSubmissionAt?: string;
  verifiedAt?: string;
  reviewCount: number;
};

export type DemoState = { tasks: DemoTask[] };

export const initialDemoState: DemoState = {
  tasks: [
    { id: "T-1042", title: "Inspect pump seals and record pressure readings", department: "Field Operations", employee: "A. Ibrahim", supervisor: "M. Okafor", due: "09:30", sop: { id: "SOP-MNT-014", title: "Rotating Equipment Inspection", version: "3.2" }, status: "assigned", reviewCount: 0 },
    { id: "T-1043", title: "Complete generator lubrication checklist", department: "Engineering", employee: "T. James", supervisor: "M. Okafor", due: "10:00", sop: { id: "SOP-ENG-008", title: "Generator Preventive Maintenance", version: "2.1" }, status: "submitted", evidence: "Generator checklist completed · 6 inspection points recorded", employeeNote: "All readings are within the specified operating range.", firstSubmissionAt: "2027-01-02T09:45:00.000Z", reviewCount: 0 },
    { id: "T-1044", title: "Verify permit-to-work close-out records", department: "HSE", employee: "S. Bello", supervisor: "R. Adeyemi", due: "11:30", sop: { id: "SOP-HSE-021", title: "Permit-to-Work Close-out", version: "4.0" }, status: "returned", evidence: "Close-out register attached · 4 permits reviewed", employeeNote: "Two permit records need an additional signature.", supervisorNote: "Please attach the signed isolation confirmation.", firstSubmissionAt: "2027-01-02T10:20:00.000Z", reviewCount: 1 },
    { id: "T-1045", title: "Complete terminal shift handover", department: "Terminal Operations", employee: "E. Nwosu", supervisor: "R. Adeyemi", due: "12:00", sop: { id: "SOP-OPS-003", title: "Terminal Shift Handover", version: "1.8" }, status: "verified", evidence: "Handover log and tank status report recorded", employeeNote: "Handover completed with incoming shift lead.", firstSubmissionAt: "2027-01-02T11:40:00.000Z", verifiedAt: "2027-01-02T11:55:00.000Z", reviewCount: 0 },
    { id: "T-1046", title: "Inspect emergency shower and eyewash stations", department: "HSE", employee: "K. Yusuf", supervisor: "R. Adeyemi", due: "13:00", sop: { id: "SOP-HSE-006", title: "Emergency Equipment Inspection", version: "2.4" }, status: "assigned", reviewCount: 0 },
    { id: "T-1047", title: "Reconcile daily production meter readings", department: "Production", employee: "P. Danjuma", supervisor: "L. Mensah", due: "14:00", sop: { id: "SOP-PROD-012", title: "Daily Meter Reconciliation", version: "5.1" }, status: "assigned", reviewCount: 0 }
  ]
};

export function submitTask(state: DemoState, taskId: string, evidence: string, note = ""): DemoState {
  const cleanEvidence = evidence.trim();
  if (!cleanEvidence) throw new Error("Evidence or completion record is required.");
  return updateTask(state, taskId, (task) => {
    if (task.status !== "assigned" && task.status !== "returned") throw new Error("Only assigned or returned tasks can be submitted.");
    return { ...task, status: "submitted", evidence: cleanEvidence, employeeNote: note.trim(), supervisorNote: undefined, firstSubmissionAt: task.firstSubmissionAt ?? new Date().toISOString() };
  });
}

export function reviewTask(state: DemoState, taskId: string, decision: ReviewDecision, note = ""): DemoState {
  const cleanNote = note.trim();
  if (decision !== "approve" && !cleanNote) throw new Error("A reason is required when returning or rejecting a task.");
  return updateTask(state, taskId, (task) => {
    if (task.status !== "submitted") throw new Error("Only submitted tasks can be reviewed.");
    if (decision === "approve") return { ...task, status: "verified", verifiedAt: new Date().toISOString(), supervisorNote: cleanNote || "Verified by supervisor.", reviewCount: task.reviewCount + 1 };
    if (decision === "return") return { ...task, status: "returned", supervisorNote: cleanNote, reviewCount: task.reviewCount + 1 };
    return { ...task, status: "rejected", supervisorNote: cleanNote, reviewCount: task.reviewCount + 1 };
  });
}

function updateTask(state: DemoState, taskId: string, change: (task: DemoTask) => DemoTask): DemoState {
  const index = state.tasks.findIndex((task) => task.id === taskId);
  if (index < 0) throw new Error("Task not found.");
  const tasks = [...state.tasks];
  tasks[index] = change(tasks[index]);
  return { ...state, tasks };
}

export function calculateKpis(tasks: DemoTask[]) {
  const total = tasks.length;
  const verified = tasks.filter((task) => task.status === "verified").length;
  const submitted = tasks.filter((task) => task.status === "submitted").length;
  const returned = tasks.filter((task) => task.status === "returned").length;
  const rejected = tasks.filter((task) => task.status === "rejected").length;
  const reviewed = tasks.filter((task) => task.reviewCount > 0);
  const firstPass = reviewed.filter((task) => task.status === "verified" && task.reviewCount === 1).length;
  return {
    total,
    verified,
    pendingReview: submitted,
    returned,
    rejected,
    complianceRate: total ? Math.round((verified / total) * 100) : 0,
    firstPassRate: reviewed.length ? Math.round((firstPass / reviewed.length) * 100) : 0
  };
}

export function calculateDepartmentKpis(tasks: DemoTask[]) {
  const departments = [...new Set(tasks.map((task) => task.department))].sort();
  return departments.map((department) => {
    const scoped = tasks.filter((task) => task.department === department);
    const kpi = calculateKpis(scoped);
    return { department, ...kpi };
  });
}
