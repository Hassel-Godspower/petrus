import { z } from "zod";

const assignmentSchema = z.object({
  roleCode: z.string().trim().min(1).max(80).optional(),
  departmentCode: z.string().trim().min(1).max(80).optional(),
}).strict();

const sopReferenceSchema = z.object({
  key: z.string().trim().min(1).max(120),
  version: z.string().trim().min(1).max(40),
}).strict();

const stepSchema = z.object({
  id: z.string().regex(/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/),
  name: z.string().trim().min(1).max(160),
  kind: z.enum(["task", "approval", "evidence", "notification"]),
  assignment: assignmentSchema.optional(),
  sopReference: sopReferenceSchema.optional(),
  evidenceRequirements: z.array(z.string().trim().min(1).max(240)).max(30).default([]),
  approvalRoleCode: z.string().trim().min(1).max(80).optional(),
  kpiEvents: z.array(z.enum([
    "task_submitted",
    "task_verified",
    "task_rejected",
    "task_completed_on_time",
    "sop_compliance_verified",
  ])).max(20).default([]),
}).strict().superRefine((step, ctx) => {
  if (step.kind === "approval" && !step.approvalRoleCode) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["approvalRoleCode"], message: "Approval steps require an approvalRoleCode." });
  }
});

const transitionSchema = z.object({
  from: z.string().min(1).max(64),
  to: z.string().min(1).max(64),
  condition: z.string().max(500).optional(),
}).strict();

export const workflowDefinitionSchema = z.object({
  schemaVersion: z.literal("1.0.0"),
  trigger: z.object({
    type: z.enum(["manual", "event", "schedule"]),
    event: z.string().trim().min(1).max(120).optional(),
    cron: z.string().trim().min(1).max(120).optional(),
  }).strict(),
  steps: z.array(stepSchema).min(1).max(100),
  transitions: z.array(transitionSchema).max(300).default([]),
}).strict().superRefine((definition, ctx) => {
  if (definition.trigger.type === "event" && !definition.trigger.event) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["trigger", "event"], message: "Event triggers require an event name." });
  }
  if (definition.trigger.type === "schedule" && !definition.trigger.cron) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["trigger", "cron"], message: "Schedule triggers require a cron expression." });
  }
  const ids = new Set(definition.steps.map((step) => step.id));
  if (ids.size !== definition.steps.length) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["steps"], message: "Step IDs must be unique." });
  }
  for (const [index, transition] of definition.transitions.entries()) {
    if (!ids.has(transition.from)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["transitions", index, "from"], message: `Unknown source step: ${transition.from}` });
    }
    if (!ids.has(transition.to)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["transitions", index, "to"], message: `Unknown target step: ${transition.to}` });
    }
  }
});

export type WorkflowDefinition = z.infer<typeof workflowDefinitionSchema>;

export const workflowKeySchema = z.string().trim().min(2).max(80).regex(/^[a-z][a-z0-9_-]*$/, "Use lowercase letters, numbers, hyphens, and underscores.");
export const workflowVersionSchema = z.string().regex(/^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)$/, "Version must use MAJOR.MINOR.PATCH format.");
