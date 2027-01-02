import assert from "node:assert/strict";
import test from "node:test";
import { getOidcConfiguration } from "./oidc-config.ts";

const names = ["NODE_ENV","PETRUS_OIDC_ENABLED","PETRUS_OIDC_ISSUER","PETRUS_OIDC_CLIENT_ID","PETRUS_OIDC_CLIENT_SECRET","PETRUS_OIDC_REDIRECT_URI","PETRUS_OIDC_SCOPES"] as const;
function withEnvironment(values: Record<string,string>, run: () => void) {
  const before = Object.fromEntries(names.map((name) => [name, process.env[name]]));
  for (const name of names) delete process.env[name];
  for (const [key, value] of Object.entries(values)) process.env[key] = value;
  try { run(); }
  finally {
    for (const name of names) {
      const value = before[name];
      if (value === undefined) delete process.env[name];
      else Reflect.set(process.env, name, value);
    }
  }
}

test("OIDC is disabled by default", () => withEnvironment({}, () => {
  const config = getOidcConfiguration();
  assert.equal(config.enabled, false);
  assert.equal(config.configured, false);
}));

test("accepts secure production configuration and openid scope", () => withEnvironment({
  NODE_ENV:"production", PETRUS_OIDC_ENABLED:"true",
  PETRUS_OIDC_ISSUER:"https://identity.example.org/realms/petrus",
  PETRUS_OIDC_CLIENT_ID:"petrus-control-plane", PETRUS_OIDC_CLIENT_SECRET:"test-secret",
  PETRUS_OIDC_REDIRECT_URI:"https://petrus.example.org/api/auth/oidc/callback",
  PETRUS_OIDC_SCOPES:"openid profile email"
}, () => {
  const config = getOidcConfiguration();
  assert.equal(config.configured, true);
  assert.deepEqual(config.missing, []);
}));

test("rejects HTTP issuer and callback in production", () => withEnvironment({
  NODE_ENV:"production", PETRUS_OIDC_ENABLED:"true",
  PETRUS_OIDC_ISSUER:"http://identity.example.org/realm",
  PETRUS_OIDC_CLIENT_ID:"petrus-control-plane", PETRUS_OIDC_CLIENT_SECRET:"test-secret",
  PETRUS_OIDC_REDIRECT_URI:"http://petrus.example.org/api/auth/oidc/callback"
}, () => {
  const config = getOidcConfiguration();
  assert.equal(config.configured, false);
  assert.ok(config.missing.some((item) => item.includes("issuer must use HTTPS")));
  assert.ok(config.missing.some((item) => item.includes("redirect URI must use HTTPS")));
}));

test("rejects callback paths that do not match the fixed callback route", () => withEnvironment({
  NODE_ENV:"production", PETRUS_OIDC_ENABLED:"true",
  PETRUS_OIDC_ISSUER:"https://identity.example.org/realm",
  PETRUS_OIDC_CLIENT_ID:"petrus-control-plane", PETRUS_OIDC_CLIENT_SECRET:"test-secret",
  PETRUS_OIDC_REDIRECT_URI:"https://petrus.example.org/redirect?to=https://attacker.example"
}, () => {
  const config = getOidcConfiguration();
  assert.equal(config.configured, false);
  assert.ok(config.missing.some((item) => item.includes("exact /api/auth/oidc/callback")));
}));

test("requires the openid scope", () => withEnvironment({
  NODE_ENV:"production", PETRUS_OIDC_ENABLED:"true",
  PETRUS_OIDC_ISSUER:"https://identity.example.org/realm",
  PETRUS_OIDC_CLIENT_ID:"petrus-control-plane", PETRUS_OIDC_CLIENT_SECRET:"test-secret",
  PETRUS_OIDC_REDIRECT_URI:"https://petrus.example.org/api/auth/oidc/callback",
  PETRUS_OIDC_SCOPES:"profile email"
}, () => {
  const config = getOidcConfiguration();
  assert.equal(config.configured, false);
  assert.ok(config.missing.some((item) => item.includes("include openid")));
}));
