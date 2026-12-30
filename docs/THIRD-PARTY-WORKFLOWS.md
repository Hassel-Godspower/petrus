# PETRUS Third-Party Workflow Components

Register of external engines referenced by PETRUS workflow integration.  
**PETRUS does not ship full upstream source trees** in the foundation archive; images are pulled at install time or bundled in offline releases under their licences.

| Component | Upstream | Licence | PETRUS use | Redistribution notes |
|-----------|----------|---------|------------|----------------------|
| Temporal Server | temporalio/temporal | MIT | Primary durable approvals | OK to distribute images + config |
| Temporal TypeScript SDK | temporalio/sdk-typescript | MIT | Workers / client | npm dependency |
| Flowable REST | flowable/flowable-engine | Apache 2.0 | Optional BPMN execution | OK; UI modeller is separate (bpmn-js) |
| bpmn-js | bpmn-io/bpmn-js | MIT | Optional diagram editor in PETRUS UI | npm dependency when modeller lands |
| Activepieces CE | activepieces/activepieces | MIT (exclude ee/) | Optional visual integrations | CE only; no packages/ee |
| Node-RED | node-red/node-red | Apache 2.0 | Optional OT event flows | OK |
| Langflow | langflow-ai/langflow | MIT | Optional AI lab | Not for unsupervised HSE closures |
| PostgreSQL | postgres | PostgreSQL Licence | All engines + PETRUS | OK |
| Redis | redis | BSD | Activepieces only | OK |

## SBOM

Each official PETRUS release that includes offline images must list image digests and licences in the release manifest.

## Updates

Pin versions in `docker-compose.workflows.yml`. Review upstream CHANGELOG and LICENSE before bumping.
