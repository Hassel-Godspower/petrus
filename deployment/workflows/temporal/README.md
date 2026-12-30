# Flowable (optional BPMN) for PETRUS

**Upstream:** flowable/flowable-engine (Apache 2.0)  
**Image:** `flowable/flowable-rest`

## Role

Execute BPMN 2.0 process definitions for customers who want standards-based visual processes.  
PETRUS control plane remains the case system of record; Flowable is the optional execution engine.

## Start

```bash
docker compose -f docker-compose.workflows.yml --profile flowable up -d
# REST API: http://localhost:8081/flowable-rest
```

## PETRUS integration (later)

1. Model processes with **bpmn-js** inside PETRUS UI (not Flowable commercial Design).
2. Deploy BPMN XML via Flowable REST.
3. Map task complete events → `POST` case status / signals in PETRUS.

## Note

Open-source Flowable does not include the commercial modeller. Use bpmn-js (MIT) in PETRUS.
