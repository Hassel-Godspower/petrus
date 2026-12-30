# PETRUS Workflow Engine Evaluation (Revised)

**Status:** Decision design — revised after n8n licence exclusion  
**Version:** 0.1.1  
**Constraint:** Must be copyable / modifiable / redistributable inside commercial, customer-installed PETRUS. Prefer MIT or Apache 2.0. No Sustainable Use / fair-code / AGPL copyleft for core runtime if we ship it inside the product.

---

## 1. Why n8n is out

n8n uses the **Sustainable Use License** (fair-code, not OSI open source). It restricts commercial redistribution and competing hosted use. That conflicts with shipping PETRUS as downloadable enterprise software owned by HighValue and operated by oil companies.

Do **not** vendor, fork, or embed n8n.

---

## 2. What PETRUS actually needs (two layers)

| Layer | Job | Users |
|-------|-----|--------|
| **A. Business process / approvals** | Complaints, leave, procurement, lab approval, maintenance — long-running human tasks, versioning, audit | Employees + management |
| **B. Integration / automation** | Connect SCADA gateways, ERP, email, webhooks, optional AI steps — event and connector oriented | Admins / integrators |

These should not be forced into one product. One engine for durable approvals; a separate optional visual automation stack for integrations.

---

## 3. Best repos you can copy, modify, and reconfigure

### Tier 1 — recommended for PETRUS

| Project | Repo | Licence | Role in PETRUS | Stack |
|---------|------|---------|----------------|-------|
| **Temporal** | github.com/temporalio/temporal + TS SDK | **MIT** | **Primary durable approval engine** | Go server + TypeScript workers |
| **Flowable Engine** | github.com/flowable/flowable-engine | **Apache 2.0** | **Optional BPMN 2.0 engine** (visual standard processes) | Java; REST API from Node |
| **Activepieces (CE only)** | github.com/activepieces/activepieces | **MIT core** (packages/ee/ is commercial — **exclude**) | **Optional visual integration builder** (n8n-like) | TypeScript |
| **Node-RED** | github.com/node-red/node-red | **Apache 2.0** | Optional OT/event flow prototyping (already on master list) | Node.js |

### Tier 2 — useful but secondary

| Project | Licence | Notes |
|---------|---------|--------|
| **bpmn-js** (bpmn.io) | MIT | **Diagram editor only** — not an execution engine. Pair with Flowable or a custom runner |
| **@bpmnkit/core** | MIT | TypeScript BPMN parse/build/layout — good for PETRUS-native modeller UI |
| **Langflow** | MIT | Agentic / LLM workflow canvas — optional lab for AI features, not core approvals |
| **Flowise** | Apache 2.0 (ee separate) | Similar to Langflow; keep out of core runtime unless needed |
| **Kestra** | Apache 2.0 | YAML orchestration; stronger for data jobs than human approvals |
| **Huginn** | MIT | Agent-style watchers; niche |

### Do not embed (licence or product mismatch)

| Project | Why |
|---------|-----|
| **n8n** | Sustainable Use License |
| **Automatisch** | AGPL-3.0 |
| **Windmill** | AGPL + mixed; redistribution of full product is awkward |
| **Camunda 8** | Production self-managed needs commercial licence |
| **Camunda 7 CE** | End of life (Oct 2025) |

---

## 4. Recommended architecture for PETRUS

```text
                    +-------------------------------------+
                    |  PETRUS Control Plane (Next.js/TS)  |
                    |  cases API · inbox · audit · RBAC   |
                    +------------------+------------------+
                                       |
              +------------------------+------------------------+
              v                        v                        v
     +----------------+      +-----------------+      +------------------+
     | Temporal       |      | Flowable (opt)  |      | Activepieces CE  |
     | MIT            |      | Apache 2.0      |      | MIT core only    |
     | Durable code   |      | BPMN 2.0 REST   |      | Visual connectors|
     | workflows      |      | human tasks     |      | integrations     |
     | TypeScript     |      | Java service    |      | TypeScript       |
     +----------------+      +-----------------+      +------------------+
              |                        |                        |
              +------------------------+------------------------+
                                       |
                          Customer PostgreSQL
                     (system of record for cases)
```

### Decision summary

| Need | Choose | Copy/modify? |
|------|--------|--------------|
| Core complaints / leave / PO approvals | **Temporal** | Yes — own workflow code in @petrus/workflows |
| Visual BPMN that process owners recognise | **Flowable OSS** + **bpmn-js** modeller | Yes — engine via REST; modeller UI we control |
| n8n-style visual integrations without n8n licence | **Activepieces Community (MIT paths only)** | Yes — fork CE, strip packages/ee/, ship as optional module |
| OT / MQTT / event wiring prototypes | **Node-RED** | Yes — optional sidecar, not core |
| Agentic LLM experiments | **Langflow** (optional, offline) | Optional lab only |

---

## 5. Visual BPMN — yes, it can work

Flowable open source is **Apache 2.0**, embeddable or runnable as a REST service, with BPMN 2.0 + CMMN + DMN engines. There is **no full commercial modeller in the OSS package**; the vendor Design app is commercial.

**Practical PETRUS approach:**

1. Run **Flowable engines** as a Docker service (Java) with REST API.
2. Build PETRUS UI with **bpmn-js** (MIT) or **@bpmnkit/core** so customers draw BPMN inside PETRUS branding.
3. Deploy BPMN XML to Flowable via REST; map task completion back to PETRUS cases + audit.
4. Keep **Temporal** for code-defined, highly reliable long-running paths (or use Temporal alone in v1 and add Flowable when visual BPMN is sold as a module).

Camunda 8 is **not** free for production self-host; do not plan on it for customer offline installs.

---

## 6. Activepieces as the n8n replacement

Closest legitimate swap:

- Repo: activepieces/activepieces
- **MIT** for everything outside packages/ee/ and related ee server paths
- TypeScript pieces (fits PETRUS)
- Visual builder, human-in-the-loop steps, self-host Docker
- Strong connector/MCP ecosystem

**Rules if we adopt it:**

1. Ship **Community Edition only**.
2. Never include or depend on packages/ee/ in the PETRUS offline bundle.
3. Maintain a third-party register + SBOM; keep Activepieces attribution.
4. Prefer **optional module** (integration plane), not the core approval system of record.
5. Re-read their LICENSE on every upgrade before release.

Do **not** treat Activepieces agents/SSO/audit enterprise features as free — those sit behind commercial boundaries in current docs.

---

## 7. Agentic libraries (optional, not core)

| Library | Licence | Use |
|---------|---------|-----|
| Langflow | MIT | Visual LLM agent graphs; R&D / optional AI module |
| Flowise | Apache 2.0 (+ ee) | Similar; verify ee paths |
| Temporal + LLM activities | MIT | Production-safe: agents as Temporal activities with human approval gates |

For oil & gas operational approvals, **agentic automation must stay behind human approval and audit**. Do not let an LLM silently close a safety or compliance case.

---

## 8. Revised implementation phases

| Phase | Work |
|-------|------|
| **W0** | cases / case_events tables + reference numbers + REST API (engine-agnostic) |
| **W1** | Temporal in Compose (dev profile) + @petrus/workflows worker + complaint workflow |
| **W2** | Leave + purchase requisition workflows; inbox UI |
| **W3** | Optional: Flowable service + bpmn-js modeller for customer-designed BPMN |
| **W4** | Optional: Activepieces CE as integration module (connectors only, MIT tree) |
| **W5** | Node-RED profile for OT prototyping (already listed in master directive) |

---

## 9. Final recommendation (actionable)

1. **Do not use n8n.**
2. **Primary engine: Temporal** — best fit for durable, versioned, TypeScript, MIT, customer self-host.
3. **Visual BPMN: Flowable OSS + bpmn-js** when customers need standards-based diagrams — not required for first milestone.
4. **n8n-like visual automation: Activepieces CE (MIT only)** as optional integration plane — strip enterprise dirs.
5. **Agentic:** Temporal activities + optional Langflow lab; never unsupervised on HSE/compliance closures.

Legal note: re-verify each project's LICENSE and ee/ boundaries at the version you pin. This document is engineering guidance, not legal advice.

---

## 10. Repos to bookmark

```text
https://github.com/temporalio/temporal
https://github.com/temporalio/sdk-typescript
https://github.com/flowable/flowable-engine
https://github.com/bpmn-io/bpmn-js
https://github.com/activepieces/activepieces   # MIT core only
https://github.com/node-red/node-red
https://github.com/langflow-ai/langflow        # optional agentic
```
