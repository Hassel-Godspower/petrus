import { describe, expect, it } from "vitest";
import { calculateKpis, initialDemoState, reviewTask, submitTask } from "./demo-operations";

describe("PETRUS demo task lifecycle", () => {
  it("requires evidence before employee submission", () => {
    expect(() => submitTask(initialDemoState, "T-1042", "   ")).toThrow(/evidence/i);
  });

  it("allows employee submission and prevents employee self-verification", () => {
    const submitted = submitTask(initialDemoState, "T-1042", "Pressure reading: 4.2 bar");
    expect(submitted.tasks.find((task) => task.id === "T-1042")?.status).toBe("submitted");
    expect(() => submitTask(submitted, "T-1042", "second submission")).toThrow(/assigned or returned/i);
  });

  it("requires a reason when a supervisor returns or rejects work", () => {
    const submitted = submitTask(initialDemoState, "T-1042", "Inspection log complete");
    expect(() => reviewTask(submitted, "T-1042", "return")).toThrow(/reason/i);
    expect(() => reviewTask(submitted, "T-1042", "reject")).toThrow(/reason/i);
  });

  it("only counts supervisor-verified tasks in compliance", () => {
    const submitted = submitTask(initialDemoState, "T-1042", "Inspection log complete");
    const returned = reviewTask(submitted, "T-1042", "return", "Attach a signed checklist.");
    const kpi = calculateKpis(returned.tasks);
    expect(kpi.verified).toBe(1);
    expect(kpi.pendingReview).toBe(1);
    expect(kpi.complianceRate).toBe(17);
  });

  it("records supervisor approval as verified and counts it", () => {
    const submitted = submitTask(initialDemoState, "T-1042", "Inspection log complete");
    const verified = reviewTask(submitted, "T-1042", "approve");
    expect(verified.tasks.find((task) => task.id === "T-1042")?.status).toBe("verified");
    expect(calculateKpis(verified.tasks).verified).toBe(2);
  });

  it("retains the SOP version on the task across lifecycle changes", () => {
    const originalVersion = initialDemoState.tasks[0].sop.version;
    const submitted = submitTask(initialDemoState, "T-1042", "Inspection log complete");
    const verified = reviewTask(submitted, "T-1042", "approve");
    expect(verified.tasks[0].sop.version).toBe(originalVersion);
    expect(initialDemoState.tasks[0].sop.version).toBe(originalVersion);
  });
});
