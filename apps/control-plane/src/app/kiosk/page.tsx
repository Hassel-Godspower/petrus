"use client";

import { useState, useEffect, type FormEvent } from "react";
import Link from "next/link";

type Company = { id: string; name: string; slug: string };
type Employee = {
  id: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  status: string;
};

/**
 * Management-authorised onsite attendance terminal (kiosk mode).
 * - Employees register check-in / check-out by employee number.
 * - No management settings are exposed on this surface.
 * - Designed for a dedicated terminal at a facility.
 */
export default function KioskPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [employeeNumber, setEmployeeNumber] = useState("");
  const [eventType, setEventType] = useState<"check_in" | "check_out">(
    "check_in"
  );
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">(
    "idle"
  );
  const [message, setMessage] = useState("");
  const [lastEmployee, setLastEmployee] = useState<Employee | null>(null);
  const [clock, setClock] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    fetch("/api/companies")
      .then((r) => r.json())
      .then((d) => {
        const list: Company[] = d.companies || [];
        setCompanies(list);
        if (list.length === 1) setCompanyId(list[0].id);
      })
      .catch(() => setMessage("Unable to load companies. Check database."));
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!companyId || !employeeNumber.trim()) {
      setStatus("error");
      setMessage("Select company and enter employee number.");
      return;
    }

    setStatus("loading");
    setMessage("");
    setLastEmployee(null);

    try {
      // Resolve employee by number within company
      const listRes = await fetch(
        `/api/employees?companyId=${encodeURIComponent(companyId)}`
      );
      const listData = await listRes.json();
      if (!listRes.ok) throw new Error(listData.error || "Employee lookup failed");

      const emp: Employee | undefined = (listData.employees || []).find(
        (x: Employee) =>
          x.employeeNumber.toUpperCase() === employeeNumber.trim().toUpperCase()
      );
      if (!emp) {
        setStatus("error");
        setMessage("Employee not found. Check the number and try again.");
        return;
      }
      if (emp.status !== "active") {
        setStatus("error");
        setMessage(`Employee status is ${emp.status}. Registration denied.`);
        return;
      }

      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyId,
          employeeId: emp.id,
          eventType,
          identificationMethod: "manual",
          source: "kiosk",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMessage(data.message || data.error || "Registration failed");
        return;
      }

      setStatus("success");
      setLastEmployee(emp);
      setMessage(
        `${eventType === "check_in" ? "Checked in" : "Checked out"} at ${new Date(
          data.event.eventAt
        ).toLocaleTimeString()}`
      );
      setEmployeeNumber("");
    } catch (err: any) {
      setStatus("error");
      setMessage(err?.message || "Network or server error");
    }
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#07111e",
        color: "#e8eef6",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <div style={{ maxWidth: 480, width: "100%" }}>
        <div
          style={{
            textAlign: "center",
            marginBottom: 32,
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: "#d6a64b",
              color: "#07111e",
              display: "inline-grid",
              placeItems: "center",
              fontWeight: 900,
              fontSize: 24,
              marginBottom: 12,
            }}
          >
            P
          </div>
          <div style={{ letterSpacing: 3, fontWeight: 800, fontSize: 14 }}>
            PETRUS
          </div>
          <div style={{ color: "#9aabc0", fontSize: 12, marginTop: 4 }}>
            ATTENDANCE TERMINAL
          </div>
          <div
            style={{
              marginTop: 16,
              fontSize: 28,
              fontWeight: 700,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {clock.toLocaleTimeString()}
          </div>
          <div style={{ color: "#879bb1", fontSize: 13 }}>
            {clock.toLocaleDateString(undefined, {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </div>
        </div>

        <form
          onSubmit={submit}
          style={{
            background: "#0f1c2b",
            border: "1px solid #23364b",
            borderRadius: 16,
            padding: 28,
          }}
        >
          {companies.length > 1 && (
            <label style={{ display: "block", marginBottom: 16 }}>
              <span style={{ fontSize: 12, color: "#9aabc0" }}>Company</span>
              <select
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value)}
                style={inputStyle}
              >
                <option value="">Select…</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
            <button
              type="button"
              onClick={() => setEventType("check_in")}
              style={{
                ...tabStyle,
                background: eventType === "check_in" ? "#1a3a2a" : "#132030",
                borderColor: eventType === "check_in" ? "#2d6a4f" : "#23364b",
                color: eventType === "check_in" ? "#6ee7b7" : "#9aabc0",
              }}
            >
              Check In
            </button>
            <button
              type="button"
              onClick={() => setEventType("check_out")}
              style={{
                ...tabStyle,
                background: eventType === "check_out" ? "#3a1a1a" : "#132030",
                borderColor: eventType === "check_out" ? "#7a2a2a" : "#23364b",
                color: eventType === "check_out" ? "#fca5a5" : "#9aabc0",
              }}
            >
              Check Out
            </button>
          </div>

          <label style={{ display: "block", marginBottom: 20 }}>
            <span style={{ fontSize: 12, color: "#9aabc0" }}>
              Employee Number
            </span>
            <input
              autoFocus
              value={employeeNumber}
              onChange={(e) => setEmployeeNumber(e.target.value)}
              placeholder="e.g. EMP-0042"
              style={{ ...inputStyle, fontSize: 22, letterSpacing: 1 }}
              autoComplete="off"
            />
          </label>

          <button
            type="submit"
            disabled={status === "loading"}
            style={{
              width: "100%",
              padding: "16px 20px",
              borderRadius: 12,
              border: "none",
              background: "#d6a64b",
              color: "#07111e",
              fontWeight: 800,
              fontSize: 16,
              cursor: status === "loading" ? "wait" : "pointer",
              opacity: status === "loading" ? 0.7 : 1,
            }}
          >
            {status === "loading"
              ? "Recording…"
              : eventType === "check_in"
                ? "Register Check-In"
                : "Register Check-Out"}
          </button>

          {message && (
            <div
              style={{
                marginTop: 18,
                padding: 14,
                borderRadius: 10,
                background:
                  status === "success"
                    ? "#0f2a1f"
                    : status === "error"
                      ? "#2a1212"
                      : "#132030",
                border: `1px solid ${
                  status === "success"
                    ? "#2d6a4f"
                    : status === "error"
                      ? "#7a2a2a"
                      : "#23364b"
                }`,
                color:
                  status === "success"
                    ? "#6ee7b7"
                    : status === "error"
                      ? "#fca5a5"
                      : "#aebdd0",
                fontSize: 14,
                textAlign: "center",
              }}
            >
              {lastEmployee && status === "success" && (
                <div style={{ fontWeight: 700, marginBottom: 4 }}>
                  {lastEmployee.firstName} {lastEmployee.lastName} (
                  {lastEmployee.employeeNumber})
                </div>
              )}
              {message}
            </div>
          )}
        </form>

        <div
          style={{
            marginTop: 24,
            textAlign: "center",
            fontSize: 11,
            color: "#5a6d82",
          }}
        >
          Management terminal only · No settings on this screen
          <br />
          <Link href="/" style={{ color: "#879bb1", marginTop: 8, display: "inline-block" }}>
            ← Control plane
          </Link>
        </div>
      </div>
    </main>
  );
}

const inputStyle: React.CSSProperties = {
  display: "block",
  width: "100%",
  marginTop: 6,
  padding: "12px 14px",
  borderRadius: 10,
  border: "1px solid #30445b",
  background: "#0a1520",
  color: "#e8eef6",
  fontSize: 16,
  boxSizing: "border-box",
};

const tabStyle: React.CSSProperties = {
  flex: 1,
  padding: "12px 8px",
  borderRadius: 10,
  border: "1px solid",
  fontWeight: 700,
  fontSize: 14,
  cursor: "pointer",
};
