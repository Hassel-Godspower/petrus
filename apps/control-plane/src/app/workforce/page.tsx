"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";

type Company = { id: string; name: string; slug: string };
type Employee = {
  id: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  email: string | null;
  status: string;
  facilityId: string | null;
  departmentId: string | null;
  createdAt: string;
};
type AttendanceEvent = {
  id: string;
  employeeId: string;
  eventType: string;
  eventAt: string;
  source: string;
  identificationMethod: string | null;
  notes: string | null;
  facilityId: string | null;
};

export default function WorkforcePage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [events, setEvents] = useState<AttendanceEvent[]>([]);
  const [tab, setTab] = useState<"employees" | "attendance">("employees");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);

  // New employee form
  const [empNumber, setEmpNumber] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [formMsg, setFormMsg] = useState("");

  useEffect(() => {
    fetch("/api/companies")
      .then((r) => r.json())
      .then((d) => {
        const list: Company[] = d.companies || [];
        setCompanies(list);
        if (list.length === 1) setCompanyId(list[0].id);
      })
      .catch(() => setError("Unable to load companies."));
  }, []);

  useEffect(() => {
    if (!companyId) {
      setEmployees([]);
      setEvents([]);
      return;
    }
    loadData(companyId);
  }, [companyId]);

  async function loadData(cid: string) {
    setLoading(true);
    setError("");
    try {
      const [empRes, attRes] = await Promise.all([
        fetch(`/api/employees?companyId=${encodeURIComponent(cid)}`),
        fetch(`/api/attendance?companyId=${encodeURIComponent(cid)}`),
      ]);
      const empData = await empRes.json();
      const attData = await attRes.json();
      if (!empRes.ok) throw new Error(empData.error || "Employees failed");
      if (!attRes.ok) throw new Error(attData.error || "Attendance failed");
      setEmployees(empData.employees || []);
      setEvents(attData.events || []);
    } catch (e: any) {
      setError(e?.message || "Load failed");
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    const slug = companies[0]?.slug;
    if (slug) await fetch(`/api/portal/${slug}/logout`, { method: "POST" });
    window.location.href = slug ? `/portal/${slug}` : "/";
  }

  async function createEmployee(e: FormEvent) {
    e.preventDefault();
    if (!companyId) return;
    setFormMsg("");
    try {
      const res = await fetch("/api/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyId,
          employeeNumber: empNumber,
          firstName,
          lastName,
          email: email || undefined,
          status: "active",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormMsg(data.error || "Create failed");
        return;
      }
      setEmpNumber("");
      setFirstName("");
      setLastName("");
      setEmail("");
      setShowForm(false);
      setFormMsg("");
      loadData(companyId);
    } catch (err: any) {
      setFormMsg(err?.message || "Network error");
    }
  }

  const empMap = Object.fromEntries(employees.map((e) => [e.id, e]));

  return (
    <main style={{ maxWidth: 1100, margin: "0 auto", padding: "32px 24px" }}>
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 28,
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <Link
            href="/"
            style={{ fontSize: 12, color: "#879bb1", textDecoration: "none" }}
          >
            ← Control plane
          </Link>
          <h1 style={{ margin: "8px 0 0", fontSize: 28, letterSpacing: -0.5 }}>
            Workforce
          </h1>
          <p style={{ margin: "6px 0 0", color: "#9aabc0", fontSize: 14 }}>
            Employees and attendance for the selected company installation.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <select
            value={companyId}
            onChange={(e) => setCompanyId(e.target.value)}
            style={selectStyle}
          >
            <option value="">Select company…</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {companies.length === 1 && (
            <button type="button" onClick={logout} style={inactiveTab}>
              Sign out
            </button>
          )}
          {tab === "employees" && companyId && (
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              style={primaryBtn}
            >
              {showForm ? "Cancel" : "+ Add employee"}
            </button>
          )}
        </div>
      </header>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        <button
          type="button"
          onClick={() => setTab("employees")}
          style={tab === "employees" ? activeTab : inactiveTab}
        >
          Employees ({employees.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("attendance")}
          style={tab === "attendance" ? activeTab : inactiveTab}
        >
          Attendance ({events.length})
        </button>
        <Link
          href="/kiosk"
          style={{
            ...inactiveTab,
            textDecoration: "none",
            marginLeft: "auto",
          }}
        >
          Open kiosk →
        </Link>
      </div>

      {error && (
        <div
          style={{
            padding: 12,
            marginBottom: 16,
            borderRadius: 10,
            background: "#2a1212",
            border: "1px solid #7a2a2a",
            color: "#fca5a5",
            fontSize: 14,
          }}
        >
          {error}
        </div>
      )}

      {!companyId && (
        <div style={{ color: "#879bb1", padding: 40, textAlign: "center" }}>
          Select a company to manage workforce and attendance.
        </div>
      )}

      {companyId && showForm && tab === "employees" && (
        <form
          onSubmit={createEmployee}
          style={{
            background: "#0f1c2b",
            border: "1px solid #23364b",
            borderRadius: 14,
            padding: 20,
            marginBottom: 20,
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 12,
          }}
        >
          <Field label="Employee number">
            <input
              required
              value={empNumber}
              onChange={(e) => setEmpNumber(e.target.value)}
              placeholder="EMP-0042"
              style={inputStyle}
            />
          </Field>
          <Field label="First name">
            <input
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              style={inputStyle}
            />
          </Field>
          <Field label="Last name">
            <input
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              style={inputStyle}
            />
          </Field>
          <Field label="Email (optional)">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={inputStyle}
            />
          </Field>
          <div style={{ display: "flex", alignItems: "end", gap: 8 }}>
            <button type="submit" style={primaryBtn}>
              Create
            </button>
            {formMsg && (
              <span style={{ color: "#fca5a5", fontSize: 13 }}>{formMsg}</span>
            )}
          </div>
        </form>
      )}

      {companyId && tab === "employees" && (
        <div
          style={{
            background: "#0f1c2b",
            border: "1px solid #23364b",
            borderRadius: 14,
            overflow: "hidden",
          }}
        >
          {loading ? (
            <div style={{ padding: 32, color: "#879bb1" }}>Loading…</div>
          ) : employees.length === 0 ? (
            <div style={{ padding: 32, color: "#879bb1" }}>
              No employees yet. Add the first employee above.
            </div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #23364b" }}>
                  {["Number", "Name", "Email", "Status", "Created"].map((h) => (
                    <th key={h} style={thStyle}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {employees.map((e) => (
                  <tr key={e.id} style={{ borderBottom: "1px solid #1a2a3a" }}>
                    <td style={tdStyle}>
                      <code style={{ color: "#d6a64b" }}>{e.employeeNumber}</code>
                    </td>
                    <td style={tdStyle}>
                      {e.firstName} {e.lastName}
                    </td>
                    <td style={{ ...tdStyle, color: "#9aabc0" }}>
                      {e.email || "—"}
                    </td>
                    <td style={tdStyle}>
                      <StatusBadge status={e.status} />
                    </td>
                    <td style={{ ...tdStyle, color: "#879bb1", fontSize: 13 }}>
                      {new Date(e.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {companyId && tab === "attendance" && (
        <div
          style={{
            background: "#0f1c2b",
            border: "1px solid #23364b",
            borderRadius: 14,
            overflow: "hidden",
          }}
        >
          {loading ? (
            <div style={{ padding: 32, color: "#879bb1" }}>Loading…</div>
          ) : events.length === 0 ? (
            <div style={{ padding: 32, color: "#879bb1" }}>
              No attendance events yet. Use the kiosk or API to register
              check-ins.
            </div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #23364b" }}>
                  {["Time", "Employee", "Event", "Source", "Method", "Notes"].map(
                    (h) => (
                      <th key={h} style={thStyle}>
                        {h}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {events.map((ev) => {
                  const emp = empMap[ev.employeeId];
                  return (
                    <tr
                      key={ev.id}
                      style={{ borderBottom: "1px solid #1a2a3a" }}
                    >
                      <td style={{ ...tdStyle, whiteSpace: "nowrap", fontSize: 13 }}>
                        {new Date(ev.eventAt).toLocaleString()}
                      </td>
                      <td style={tdStyle}>
                        {emp ? (
                          <>
                            {emp.firstName} {emp.lastName}{" "}
                            <span style={{ color: "#879bb1", fontSize: 12 }}>
                              ({emp.employeeNumber})
                            </span>
                          </>
                        ) : (
                          <span style={{ color: "#879bb1" }}>
                            {ev.employeeId.slice(0, 8)}…
                          </span>
                        )}
                      </td>
                      <td style={tdStyle}>
                        <EventBadge type={ev.eventType} />
                      </td>
                      <td style={{ ...tdStyle, color: "#9aabc0" }}>
                        {ev.source}
                      </td>
                      <td style={{ ...tdStyle, color: "#9aabc0" }}>
                        {ev.identificationMethod || "—"}
                      </td>
                      <td
                        style={{
                          ...tdStyle,
                          color: "#879bb1",
                          maxWidth: 200,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {ev.notes || "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </main>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label style={{ display: "block" }}>
      <span style={{ fontSize: 11, color: "#9aabc0" }}>{label}</span>
      <div style={{ marginTop: 4 }}>{children}</div>
    </label>
  );
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, { bg: string; fg: string }> = {
    active: { bg: "#0f2a1f", fg: "#6ee7b7" },
    suspended: { bg: "#2a2410", fg: "#fbbf24" },
    terminated: { bg: "#2a1212", fg: "#fca5a5" },
  };
  const c = colors[status] || { bg: "#1a2a3a", fg: "#9aabc0" };
  return (
    <span
      style={{
        fontSize: 11,
        padding: "3px 8px",
        borderRadius: 99,
        background: c.bg,
        color: c.fg,
        fontWeight: 600,
        textTransform: "uppercase",
        letterSpacing: 0.5,
      }}
    >
      {status}
    </span>
  );
}

function EventBadge({ type }: { type: string }) {
  const colors: Record<string, { bg: string; fg: string }> = {
    check_in: { bg: "#0f2a1f", fg: "#6ee7b7" },
    check_out: { bg: "#1a2030", fg: "#93c5fd" },
    correction: { bg: "#2a2410", fg: "#fbbf24" },
  };
  const c = colors[type] || { bg: "#1a2a3a", fg: "#9aabc0" };
  const label =
    type === "check_in"
      ? "Check-in"
      : type === "check_out"
        ? "Check-out"
        : type === "correction"
          ? "Correction"
          : type;
  return (
    <span
      style={{
        fontSize: 11,
        padding: "3px 8px",
        borderRadius: 99,
        background: c.bg,
        color: c.fg,
        fontWeight: 600,
      }}
    >
      {label}
    </span>
  );
}

const selectStyle: React.CSSProperties = {
  padding: "10px 12px",
  borderRadius: 10,
  border: "1px solid #30445b",
  background: "#0a1520",
  color: "#e8eef6",
  fontSize: 14,
  minWidth: 180,
};

const inputStyle: React.CSSProperties = {
  display: "block",
  width: "100%",
  padding: "10px 12px",
  borderRadius: 8,
  border: "1px solid #30445b",
  background: "#0a1520",
  color: "#e8eef6",
  fontSize: 14,
  boxSizing: "border-box",
};

const primaryBtn: React.CSSProperties = {
  padding: "10px 16px",
  borderRadius: 10,
  border: "none",
  background: "#d6a64b",
  color: "#07111e",
  fontWeight: 700,
  fontSize: 13,
  cursor: "pointer",
  whiteSpace: "nowrap",
};

const activeTab: React.CSSProperties = {
  padding: "10px 16px",
  borderRadius: 10,
  border: "1px solid #d6a64b",
  background: "#1a2a18",
  color: "#d6a64b",
  fontWeight: 700,
  fontSize: 13,
  cursor: "pointer",
};

const inactiveTab: React.CSSProperties = {
  padding: "10px 16px",
  borderRadius: 10,
  border: "1px solid #23364b",
  background: "#0f1c2b",
  color: "#9aabc0",
  fontWeight: 600,
  fontSize: 13,
  cursor: "pointer",
};

const thStyle: React.CSSProperties = {
  textAlign: "left",
  padding: "12px 16px",
  fontSize: 11,
  color: "#879bb1",
  fontWeight: 600,
  letterSpacing: 0.5,
  textTransform: "uppercase",
};

const tdStyle: React.CSSProperties = {
  padding: "12px 16px",
  fontSize: 14,
};
