/**
 * PETRUS Node-RED settings — OT / event flow sidecar.
 * Do not expose this UI on the public internet without customer auth.
 */
module.exports = {
  uiPort: process.env.PORT || 1880,
  uiHost: "0.0.0.0",
  flowFile: "petrus-flows.json",
  flowFilePretty: true,
  httpAdminRoot: "/admin",
  httpNodeRoot: "/api",
  functionGlobalContext: {
    petrus: {
      product: "PETRUS",
      role: "ot-event-sidecar",
      note: "Read-only industrial integrations preferred; no direct SIS control",
    },
  },
  logging: {
    console: {
      level: "info",
      metrics: false,
      audit: false,
    },
  },
  exportGlobalContextKeys: false,
  editorTheme: {
    page: { title: "PETRUS Node-RED" },
    header: { title: "PETRUS OT Flows" },
  },
};
