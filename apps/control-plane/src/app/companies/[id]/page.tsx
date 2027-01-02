import Link from "next/link";
import { notFound } from "next/navigation";
import { eq, asc } from "drizzle-orm";
import { db } from "@/lib/db";
import { companies, facilities, departments, companyModules, companyRoles } from "@/lib/schema";

export const dynamic = "force-dynamic";

function valueOrDash(value: string | null | undefined) {
  return value?.trim() || "Not configured";
}

export default async function CompanyDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = (await db.select().from(companies).where(eq(companies.id, id)).limit(1))[0];
  if (!c) notFound();

  const [fs, ds, ms, rs] = await Promise.all([
    db.select().from(facilities).where(eq(facilities.companyId, id)).orderBy(asc(facilities.name)),
    db.select().from(departments).where(eq(departments.companyId, id)).orderBy(asc(departments.name)),
    db.select().from(companyModules).where(eq(companyModules.companyId, id)),
    db.select().from(companyRoles).where(eq(companyRoles.companyId, id)),
  ]);

  const portalPath = `/portal/${c.slug}`;
  const staffUrl = c.publicBaseUrl
    ? c.publicBaseUrl.replace(/\\/+$/, "") + portalPath
    : portalPath;
  const modeLabel = c.accessMode === "gateway"
    ? "Cloudflare / managed gateway"
    : c.accessMode === "custom_domain"
      ? "Customer-managed domain"
      : "Local / customer server";

  return (
    <main style={{ maxWidth: 1000, margin: "0 auto", padding: "36px 22px" }}>
      <Link href="/companies" style={{ color: "#9aabc0" }}>← Company environments</Link>
      <section className="panel" style={{ padding: 28, marginTop: 24 }}>
        <small style={{ color: "#d6a64b" }}>INSTITUTION APPLICATION</small>
        <h1>{c.name}</h1>
        <p style={{ color: "#9aabc0" }}>{c.legalName || c.name} · {c.country} · {c.operatingModel}</p>

        <h2>Employee portal</h2>
        <p><a href={staffUrl} style={{ color: "#d6a64b" }}>{staffUrl}</a></p>
        <p style={{ color: "#9aabc0" }}>Portal: {c.portalEnabled ? "enabled" : "disabled"}</p>

        <section style={{ borderTop: "1px solid #23364b", marginTop: 28, paddingTop: 22 }}>
          <small style={{ color: "#d6a64b", letterSpacing: 1 }}>HOSTING & DOMAIN</small>
          <h2 style={{ marginTop: 8 }}>Access configuration</h2>
          <p style={{ color: "#9aabc0", lineHeight: 1.6 }}>
            PETRUS stores this institution’s operational data on its customer-owned installation.
            The access mode below controls how employees reach that installation; it does not move
            the database or files to a HighValue-hosted service.
          </p>
          <dl style={{ display: "grid", gridTemplateColumns: "minmax(150px, 220px) 1fr", gap: "12px 18px", marginTop: 20 }}>
            <dt style={{ color: "#9aabc0" }}>Access mode</dt><dd style={{ margin: 0 }}>{modeLabel} ({c.accessMode})</dd>
            <dt style={{ color: "#9aabc0" }}>Public base URL</dt><dd style={{ margin: 0, overflowWrap: "anywhere" }}>{valueOrDash(c.publicBaseUrl)}</dd>
            <dt style={{ color: "#9aabc0" }}>Gateway slug</dt><dd style={{ margin: 0 }}>{valueOrDash(c.gatewaySlug)}</dd>
            <dt style={{ color: "#9aabc0" }}>Customer domain</dt><dd style={{ margin: 0 }}>{valueOrDash(c.customDomain)}</dd>
            <dt style={{ color: "#9aabc0" }}>Portal path</dt><dd style={{ margin: 0 }}><code>{portalPath}</code></dd>
          </dl>

          {c.accessMode === "local" && (
            <div style={{ background: "#10271f", border: "1px solid #24533e", borderRadius: 10, padding: 16, marginTop: 20 }}>
              <strong style={{ color: "#86efac" }}>Local access mode</strong>
              <p style={{ color: "#b7c9c0", marginBottom: 0 }}>No Cloudflare account, gateway hostname, or HighValue routing service is required. Employees access the customer server using its configured local or customer-managed address.</p>
            </div>
          )}
          {c.accessMode === "gateway" && (
            <div style={{ background: "#2a2415", border: "1px solid #665027", borderRadius: 10, padding: 16, marginTop: 20 }}>
              <strong style={{ color: "#f6d58a" }}>Gateway configuration — verification required</strong>
              <p style={{ color: "#d8c9a7", marginBottom: 0 }}>
                The intended hostname is {c.gatewaySlug ? `${c.gatewaySlug}.${process.env.PETRUS_GATEWAY_ZONE || "petrus.highvaluesolutions.net"}` : "not yet assigned"}.
                A saved slug or URL is not proof that DNS, tunnel/origin routing, TLS, or access controls are active. The gateway operator must configure and test those components before publishing this address to staff.
              </p>
            </div>
          )}
          {c.accessMode === "custom_domain" && (
            <div style={{ background: "#2a2415", border: "1px solid #665027", borderRadius: 10, padding: 16, marginTop: 20 }}>
              <strong style={{ color: "#f6d58a" }}>Customer domain — verification required</strong>
              <p style={{ color: "#d8c9a7", marginBottom: 0 }}>
                Configure DNS and a customer-controlled reverse proxy or ingress with valid TLS for {valueOrDash(c.customDomain)}.
                PETRUS has not verified the DNS record, certificate, or external reachability.
              </p>
            </div>
          )}

          <h3 style={{ marginTop: 24 }}>Operator checklist</h3>
          <ul style={{ color: "#aebdd0", lineHeight: 1.8 }}>
            <li>Confirm the selected access mode and the customer-approved public hostname.</li>
            <li>Configure DNS and TLS at the customer or gateway edge; do not expose database ports.</li>
            <li>Route only HTTPS application traffic to the PETRUS application ingress.</li>
            <li>Restrict origin access, validate hostnames, and preserve the customer installation as the system of record.</li>
            <li>Test employee sign-in, logout, session expiry, and access from an authorised network before rollout.</li>
          </ul>
          <p style={{ color: "#879bb1", fontSize: 12 }}>
            This panel reports saved configuration only. It does not claim live DNS, tunnel, certificate, or route health.
            See <code>docs/GATEWAY-CONTRACT.md</code> for the deployment contract.
          </p>
        </section>

        <h2>Facilities ({fs.length})</h2><ul>{fs.map(f => <li key={f.id}>{f.name} ({f.code}) — {f.type}</li>)}</ul>
        <h2>Departments ({ds.length})</h2><ul>{ds.map(d => <li key={d.id}>{d.name} ({d.code})</li>)}</ul>
        <h2>Modules ({ms.length})</h2><ul>{ms.map(m => <li key={m.id}>{m.moduleKey} — {m.status}</li>)}</ul>
        <h2>Roles ({rs.length})</h2><ul>{rs.map(r => <li key={r.id}>{r.name}</li>)}</ul>
      </section>
    </main>
  );
}
