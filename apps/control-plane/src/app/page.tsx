import Link from "next/link";
import {
  Activity,
  Building2,
  ClipboardCheck,
  Database,
  HardDriveDownload,
  ShieldCheck,
  Users,
  Workflow,
} from "lucide-react";

const tiles = [
  {
    icon: Building2,
    title: "Company Application Generator",
    text: "Create a company-branded environment with operating model, facilities, departments and capabilities.",
    href: "/companies",
    tag: "READY",
  },
  {
    icon: Users,
    title: "Workforce",
    text: "Employee directory and attendance reports for management oversight.",
    href: "/workforce",
    tag: "READY",
  },
  {
    icon: ClipboardCheck,
    title: "Attendance Terminal",
    text: "Management-authorised kiosk for daily employee check-in and check-out registration.",
    href: "/kiosk",
    tag: "READY",
  },
  {
    icon: HardDriveDownload,
    title: "Deployment Manager",
    text: "Review installation status, offline deployment steps, backups and infrastructure health.",
    href: "/deployment",
    tag: "FOUNDATION",
  },
  {
    icon: Workflow,
    title: "Module Registry",
    text: "Inspect available foundation capabilities and planned oil-industry extensions.",
    href: "/modules",
    tag: "EXTENSIBLE",
  },
];

export default function Home() {
  return (
    <main style={{ maxWidth: 1180, margin: "0 auto", padding: "44px 24px" }}>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 70,
        }}
      >
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 12,
              background: "#d6a64b",
              color: "#07111e",
              display: "grid",
              placeItems: "center",
              fontWeight: 900,
            }}
          >
            P
          </div>
          <div>
            <div style={{ fontWeight: 900, letterSpacing: 3 }}>PETRUS</div>
            <div
              style={{ fontSize: 10, color: "#9aabc0", letterSpacing: 2 }}
            >
              ENTERPRISE DEPLOYMENT SYSTEM
            </div>
          </div>
        </div>
        <span
          style={{
            fontSize: 12,
            color: "#a8b7c9",
            border: "1px solid #30445b",
            padding: "8px 12px",
            borderRadius: 99,
          }}
        >
          LOCAL INSTALLATION · v0.1.1
        </span>
      </header>

      <div style={{ maxWidth: 760, marginBottom: 40 }}>
        <div
          style={{
            color: "#d6a64b",
            fontSize: 12,
            letterSpacing: 3,
            fontWeight: 700,
            marginBottom: 16,
          }}
        >
          CUSTOMER-CONTROLLED ENTERPRISE SOFTWARE
        </div>
        <h1
          style={{
            fontSize: "clamp(36px,6vw,64px)",
            lineHeight: 1.04,
            letterSpacing: -2,
            margin: "0 0 20px",
          }}
        >
          Your company. Your infrastructure.{" "}
          <span style={{ color: "#d6a64b" }}>Your PETRUS.</span>
        </h1>
        <p
          style={{
            fontSize: 17,
            lineHeight: 1.7,
            color: "#aebdd0",
            maxWidth: 650,
          }}
        >
          Install PETRUS within your own environment, configure the company
          workspace, and retain control of your operational data.
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))",
          gap: 16,
        }}
      >
        {tiles.map((t) => {
          const Icon = t.icon;
          return (
            <Link
              key={t.href}
              href={t.href}
              className="panel"
              style={{
                padding: 24,
                textDecoration: "none",
                color: "inherit",
                minHeight: 230,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Icon color="#d6a64b" size={25} />
                <span
                  style={{
                    fontSize: 10,
                    letterSpacing: 1,
                    color: "#d6a64b",
                  }}
                >
                  {t.tag}
                </span>
              </div>
              <h2 style={{ fontSize: 20, marginTop: 32 }}>{t.title}</h2>
              <p
                style={{
                  fontSize: 14,
                  lineHeight: 1.65,
                  color: "#9aabc0",
                }}
              >
                {t.text}
              </p>
              <div
                style={{
                  fontSize: 13,
                  color: "#e3b85f",
                  marginTop: 20,
                }}
              >
                Open workspace →
              </div>
            </Link>
          );
        })}
      </div>

      <div
        style={{
          display: "flex",
          gap: 20,
          flexWrap: "wrap",
          marginTop: 28,
          color: "#879bb1",
          fontSize: 12,
        }}
      >
        <span>
          <ShieldCheck
            size={14}
            style={{ verticalAlign: "middle", marginRight: 6 }}
          />
          No mandatory vendor connection
        </span>
        <span>
          <Database
            size={14}
            style={{ verticalAlign: "middle", marginRight: 6 }}
          />
          Customer-owned database
        </span>
        <span>
          <Activity
            size={14}
            style={{ verticalAlign: "middle", marginRight: 6 }}
          />
          Independent installation
        </span>
      </div>

      <footer
        style={{
          borderTop: "1px solid #23364b",
          marginTop: 70,
          paddingTop: 20,
          color: "#71859c",
          fontSize: 11,
        }}
      >
        PETRUS · A HighValue Solutions product · Foundation release 0.1.1
      </footer>
    </main>
  );
}
