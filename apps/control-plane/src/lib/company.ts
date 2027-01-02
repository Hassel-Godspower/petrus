import { z } from "zod";
export const operatingModels = ["upstream", "midstream", "downstream", "integrated"] as const;
export const facilityTypes = ["oil_field", "offshore_platform", "refinery", "terminal", "pipeline_network", "gas_processing_plant", "warehouse", "corporate_office", "other"] as const;
export const moduleCatalogue = [
  { key: "enterprise_core", label: "Enterprise Core", availability: "available" },
  { key: "workforce", label: "Workforce & Attendance", availability: "available" },
  { key: "documents", label: "Documents & Evidence", availability: "available" },
  { key: "workflow", label: "Workflow & Approvals", availability: "available" },
  { key: "complaints", label: "Complaints & Cases", availability: "planned" },
  { key: "upstream_operations", label: "Upstream Operations", availability: "planned" },
  { key: "midstream_operations", label: "Midstream Operations", availability: "planned" },
  { key: "downstream_operations", label: "Downstream Operations", availability: "planned" },
  { key: "production", label: "Production & Wells", availability: "planned" },
  { key: "pipeline_integrity", label: "Pipeline Integrity", availability: "planned" },
  { key: "laboratory_quality", label: "Laboratory & Quality", availability: "planned" },
  { key: "hse_compliance", label: "HSE & Compliance", availability: "planned" },
  { key: "maintenance_assets", label: "Maintenance & Assets", availability: "planned" },
  { key: "finance_procurement", label: "Finance & Procurement", availability: "planned" }
] as const;
const slugify = (s: string) => s.toLowerCase().trim().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const companyInputSchema = z.object({
  name: z.string().trim().min(2).max(120), legalName: z.string().trim().max(180).optional().or(z.literal("")), registrationNumber: z.string().trim().max(80).optional().or(z.literal("")), country: z.string().trim().min(2).max(80), timezone: z.string().trim().min(3).max(80).default("Africa/Lagos"), currency: z.string().trim().length(3).default("NGN"), logoUrl: z.string().url().optional().or(z.literal("")), brandPrimary: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#123B66"), brandAccent: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#D69A32"), operatingModel: z.enum(operatingModels), facilities: z.array(z.object({ name: z.string().trim().min(2).max(120), code: z.string().trim().min(2).max(24).regex(/^[A-Za-z0-9_-]+$/), type: z.enum(facilityTypes), country: z.string().trim().min(2).max(80), region: z.string().trim().max(100).optional().or(z.literal("")) })).min(1).max(250), departments: z.array(z.object({ name: z.string().trim().min(2).max(100), code: z.string().trim().min(2).max(24).regex(/^[A-Za-z0-9_-]+$/) })).max(100).default([]), modules: z.array(z.string()).default(["enterprise_core","workforce","documents","workflow"]),
  accessMode: z.enum(["local", "gateway", "custom_domain"]).default("local"),
  publicBaseUrl: z.string().url().optional().or(z.literal("")),
  customDomain: z.string().trim().max(200).optional().or(z.literal("")),
  gatewaySlugHint: z.string().trim().max(48).optional().or(z.literal("")),
}).superRefine((value, ctx) => {
  if (value.accessMode === "custom_domain" && !value.customDomain?.trim()) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["customDomain"], message: "A custom domain is required when custom-domain access is selected." });
  }
});
export type CompanyInput = z.infer<typeof companyInputSchema>;
export function makeCompanyManifest(company: any, facilityRows: any[], departmentRows: any[], modules: any[], roles: any[]) {
 return { manifestVersion: "1.0.0", generatedAt: new Date().toISOString(), generator: "PETRUS Company Application Generator", company: { id: company.id, name: company.name, slug: company.slug, legalName: company.legalName, country: company.country, timezone: company.timezone, currency: company.currency, brand: { primary: company.brandPrimary, accent: company.brandAccent, logoUrl: company.logoUrl }, operatingModel: company.operatingModel, configVersion: company.configVersion }, facilities: facilityRows, departments: departmentRows, modules, roles, deploymentBoundary: "customer-controlled-installation" };
}
export { slugify };
