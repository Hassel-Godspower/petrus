import { z } from "zod";

export const employeeStatuses = ["active", "suspended", "terminated"] as const;

export const employeeInputSchema = z.object({
  companyId: z.string().uuid(),
  employeeNumber: z
    .string()
    .trim()
    .min(1)
    .max(40)
    .regex(/^[A-Za-z0-9._-]+$/),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  departmentId: z.string().uuid().optional().nullable(),
  facilityId: z.string().uuid().optional().nullable(),
  roleId: z.string().uuid().optional().nullable(),
  status: z.enum(employeeStatuses).default("active"),
  hireDate: z.string().datetime().optional().nullable(),
});

export type EmployeeInput = z.infer<typeof employeeInputSchema>;
