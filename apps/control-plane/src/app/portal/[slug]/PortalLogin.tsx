"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function PortalLogin({
  slug,
  primary,
  accent,
}: {
  slug: string;
  primary: string;
  accent: string;
}) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await fetch(`/api/portal/${slug}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          password,
          platform: "web",
          deviceLabel: "Web browser",
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Login failed");
      if (typeof window !== "undefined") {
        sessionStorage.setItem(
          `petrus.portal.${slug}`,
          JSON.stringify({
            token: d.token,
            expiresAt: d.expiresAt,
            employee: d.employee,
            company: d.company,
          })
        );
      }
      router.push(`/workforce?companyId=${d.company.id}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      style={{
        background: "#121a28",
        border: "1px solid #243044",
        borderRadius: 12,
        padding: 20,
        marginBottom: 20,
      }}
    >
      <div style={{ fontSize: 13, color: "#9aabc0", marginBottom: 12 }}>
        Employee sign-in
      </div>
      <label style={{ display: "block", fontSize: 12, color: "#9aabc0" }}>
        Username
      </label>
      <input
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        required
        autoComplete="username"
        style={{
          width: "100%",
          marginBottom: 12,
          padding: 10,
          borderRadius: 8,
          border: "1px solid #36506b",
          background: "#0d1520",
          color: "#e8eef6",
        }}
      />
      <label style={{ display: "block", fontSize: 12, color: "#9aabc0" }}>
        Password
      </label>
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
        autoComplete="current-password"
        style={{
          width: "100%",
          marginBottom: 12,
          padding: 10,
          borderRadius: 8,
          border: "1px solid #36506b",
          background: "#0d1520",
          color: "#e8eef6",
        }}
      />
      {error && (
        <p style={{ color: "#f87171", fontSize: 13, marginBottom: 10 }}>{error}</p>
      )}
      <button
        type="submit"
        disabled={busy}
        style={{
          width: "100%",
          background: primary,
          color: "#fff",
          padding: "14px 18px",
          borderRadius: 8,
          border: 0,
          fontWeight: 600,
          cursor: busy ? "wait" : "pointer",
        }}
      >
        {busy ? "Signing in…" : "Sign in"}
      </button>
      <p style={{ fontSize: 11, color: "#6b7c90", marginTop: 12, lineHeight: 1.4 }}>
        Administrator creates the first account from the company page
        (bootstrap). Sessions are stored on this institution&apos;s server only.
      </p>
      <div style={{ marginTop: 8, fontSize: 11, color: accent }}>
        Device registration runs automatically on successful login.
      </div>
    </form>
  );
}
