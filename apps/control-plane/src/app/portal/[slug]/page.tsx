import { db } from "@/lib/db";
import { companies } from "@/lib/schema";
import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { PortalLogin } from "./PortalLogin";
import { getOidcConfiguration } from "@/lib/oidc-config";

export const dynamic = "force-dynamic";
const installationId = process.env.PETRUS_INSTALLATION_ID || "local-installation";

export default async function InstitutionalPortal({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let company: typeof companies.$inferSelect | null = null;
  try {
    const rows = await db.select().from(companies).where(and(
      eq(companies.installationId, installationId), eq(companies.slug, slug)
    )).limit(1);
    company = rows[0] ?? null;
  } catch { company = null; }
  if (!company || company.portalEnabled === false) notFound();
  const primary = company.brandPrimary || "#123B66";
  const accent = company.brandAccent || "#D69A32";
  const modules = (company.appConfig as any)?.modules as string[] | undefined;
  const oidcEnabled = getOidcConfiguration().configured;

  return (
    <main style={{ minHeight: "100vh", background: `linear-gradient(165deg, #0b1220 0%, ${primary}22 50%, #0b1220 100%)`, color: "#e8eef6", fontFamily: "system-ui, sans-serif" }}>
      <div style={{ maxWidth: 560, margin: "0 auto", padding: "48px 24px" }}>
        <div style={{ fontSize: 11, letterSpacing: 2, color: accent, marginBottom: 8 }}>PETRUS · INSTITUTIONAL PORTAL</div>
        <h1 style={{ fontSize: 32, margin: "0 0 8px", fontWeight: 650 }}>{company.name}</h1>
        <p style={{ color: "#9aabc0", marginBottom: 28, lineHeight: 1.5 }}>Official operations access for authorized employees. This portal is unique to your institution and connects only to your organisation&apos;s PETRUS server.</p>
        <PortalLogin slug={company.slug} primary={primary} accent={accent} oidcEnabled={oidcEnabled} />
        <div style={{ marginBottom: 20 }}>
          <a href={`/api/portal/${company.slug}/app-config`} style={{ display: "block", textAlign: "center", border: `1px solid ${accent}`, color: accent, padding: "12px 18px", borderRadius: 8, textDecoration: "none", fontWeight: 500 }}>Download app configuration</a>
        </div>
        {modules && modules.length > 0 && <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 12, color: "#9aabc0", marginBottom: 8 }}>Enabled modules</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{modules.map((m) => <span key={m} style={{ fontSize: 12, padding: "4px 10px", borderRadius: 999, background: "#1a2436", border: "1px solid #2a3a52" }}>{m.replace(/_/g, " ")}</span>)}</div>
        </div>}
        <p style={{ fontSize: 12, color: "#6b7c90", lineHeight: 1.5 }}>Device registration, push notifications and desktop/mobile installers will appear here as those engines are activated. Your data remains on this institution&apos;s server.</p>
      </div>
    </main>
  );
}
