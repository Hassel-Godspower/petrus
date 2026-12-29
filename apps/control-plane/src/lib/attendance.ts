import { z } from "zod";

export const attendanceEventTypes = ["check_in", "check_out", "correction"] as const;
export const attendanceSources = ["kiosk", "mobile", "supervisor", "import"] as const;
export const identificationMethods = ["badge", "pin", "biometric", "manual"] as const;

export const checkInOutSchema = z.object({
  companyId: z.string().uuid(),
  employeeId: z.string().uuid(),
  facilityId: z.string().uuid().optional().nullable(),
  eventType: z.enum(attendanceEventTypes),
  identificationMethod: z.enum(identificationMethods).optional().default("manual"),
  deviceId: z.string().max(120).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
  eventAt: z.string().datetime().optional(), // ISO; defaults to now
});

export const correctionSchema = z.object({
  companyId: z.string().uuid(),
  employeeId: z.string().uuid(),
  facilityId: z.string().uuid().optional().nullable(),
  eventType: z.enum(["check_in", "check_out"]),
  eventAt: z.string().datetime(),
  correctedBy: z.string().uuid(),
  notes: z.string().min(3).max(500),
  identificationMethod: z.enum(identificationMethods).optional().default("manual"),
  deviceId: z.string().max(120).optional().nullable(),
});

export type CheckInOutInput = z.infer<typeof checkInOutSchema>;
export type CorrectionInput = z.infer<typeof correctionSchema>;
