import {
  pgTable,
  text,
  timestamp,
  jsonb,
  uuid,
  boolean,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/**
 * PETRUS core schema — installation-scoped.
 * Every customer installation is an independent database (or strictly isolated
 * by installation_id). No cross-company data access is possible by design.
 */

export const companies = pgTable(
  "companies",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    installationId: text("installation_id").notNull(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    legalName: text("legal_name"),
    registrationNumber: text("registration_number"),
    country: text("country").notNull(),
    timezone: text("timezone").notNull().default("Africa/Lagos"),
    currency: text("currency").notNull().default("NGN"),
    logoUrl: text("logo_url"),
    brandPrimary: text("brand_primary").notNull().default("#123B66"),
    brandAccent: text("brand_accent").notNull().default("#D69A32"),
    operatingModel: text("operating_model").notNull(),
    configVersion: text("config_version").notNull().default("1.0.0"),
    status: text("status").notNull().default("active"),
    publicBaseUrl: text("public_base_url"),
    accessMode: text("access_mode").notNull().default("local"),
    gatewaySlug: text("gateway_slug"),
    customDomain: text("custom_domain"),
    portalEnabled: boolean("portal_enabled").notNull().default(true),
    appConfig: jsonb("app_config").notNull().default({}),
    createdByLabel: text("created_by_label"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    slugUnique: uniqueIndex("companies_install_slug_uq").on(t.installationId, t.slug),
    installIdx: index("companies_install_idx").on(t.installationId),
  })
);

export const institutionalApps = pgTable("institutional_apps", {
  id: uuid("id").defaultRandom().primaryKey(),
  companyId: uuid("company_id").notNull().references(() => companies.id, { onDelete: "cascade" }),
  packageVersion: text("package_version").notNull().default("1.0.0"),
  config: jsonb("config").notNull().default({}),
  status: text("status").notNull().default("active"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const facilities = pgTable(
  "facilities",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    code: text("code").notNull(),
    type: text("type").notNull(),
    country: text("country").notNull(),
    region: text("region"),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    companyCodeUq: uniqueIndex("facilities_company_code_uq").on(t.companyId, t.code),
  })
);

export const departments = pgTable(
  "departments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    code: text("code").notNull(),
    parentId: uuid("parent_id"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    companyCodeUq: uniqueIndex("departments_company_code_uq").on(t.companyId, t.code),
  })
);

export const companyModules = pgTable(
  "company_modules",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    moduleKey: text("module_key").notNull(),
    status: text("status").notNull(),
    configuration: jsonb("configuration").notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    companyModuleUq: uniqueIndex("company_module_uq").on(t.companyId, t.moduleKey),
  })
);

export const companyRoles = pgTable(
  "company_roles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    code: text("code").notNull(),
    permissions: jsonb("permissions").notNull().default([]),
    isSystem: boolean("is_system").notNull().default(false),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    companyRoleUq: uniqueIndex("company_role_uq").on(t.companyId, t.code),
  })
);

/** Employee master records — company-scoped workforce */
export const employees = pgTable(
  "employees",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    employeeNumber: text("employee_number").notNull(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    email: text("email"),
    phone: text("phone"),
    departmentId: uuid("department_id").references(() => departments.id, {
      onDelete: "set null",
    }),
    facilityId: uuid("facility_id").references(() => facilities.id, {
      onDelete: "set null",
    }),
    roleId: uuid("role_id").references(() => companyRoles.id, {
      onDelete: "set null",
    }),
    status: text("status").notNull().default("active"), // active | suspended | terminated
    hireDate: timestamp("hire_date", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    companyEmpNumUq: uniqueIndex("employees_company_number_uq").on(
      t.companyId,
      t.employeeNumber
    ),
    companyEmailUq: uniqueIndex("employees_company_email_uq").on(t.companyId, t.email),
  })
);

/**
 * Local identity mapping.
 * In production this will be linked to a customer-operated OIDC provider (Keycloak etc.).
 * Development mode may use local credentials only.
 */
export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    employeeId: uuid("employee_id").references(() => employees.id, {
      onDelete: "set null",
    }),
    username: text("username").notNull(),
    email: text("email"),
    passwordHash: text("password_hash"), // null when using external IdP only
    externalSubject: text("external_subject"), // OIDC sub claim
    externalIssuer: text("external_issuer"), // OIDC iss claim
    mfaEnabled: boolean("mfa_enabled").notNull().default(false),
    status: text("status").notNull().default("active"),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    companyUsernameUq: uniqueIndex("users_company_username_uq").on(
      t.companyId,
      t.username
    ),
  })
);

/** Session records for local / hybrid auth (short-lived) */
export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    deviceId: text("device_id"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    tokenIdx: index("sessions_token_idx").on(t.tokenHash),
    userIdx: index("sessions_user_idx").on(t.userId),
  })
);

/**
 * Daily attendance / registration events.
 * Supports the management-authorised onsite terminal (kiosk mode).
 */
export const attendanceEvents = pgTable(
  "attendance_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),
    facilityId: uuid("facility_id").references(() => facilities.id, {
      onDelete: "set null",
    }),
    eventType: text("event_type").notNull(), // check_in | check_out | correction
    eventAt: timestamp("event_at", { withTimezone: true }).notNull().defaultNow(),
    source: text("source").notNull().default("kiosk"), // kiosk | mobile | supervisor | import
    deviceId: text("device_id"),
    identificationMethod: text("identification_method"), // badge | pin | biometric | manual
    notes: text("notes"),
    correctedBy: uuid("corrected_by").references(() => employees.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    companyEmpTimeIdx: index("attendance_company_emp_time_idx").on(
      t.companyId,
      t.employeeId,
      t.eventAt
    ),
    facilityTimeIdx: index("attendance_facility_time_idx").on(t.facilityId, t.eventAt),
  })
);

export const auditEvents = pgTable(
  "audit_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id").references(() => companies.id, {
      onDelete: "set null",
    }),
    actor: text("actor").notNull(),
    action: text("action").notNull(),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id"),
    metadata: jsonb("metadata").notNull().default({}),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    companyTimeIdx: index("audit_company_time_idx").on(t.companyId, t.occurredAt),
  })
);

export const installationSettings = pgTable("installation_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
