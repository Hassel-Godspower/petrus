# Langflow (optional agentic lab) for PETRUS

**Upstream:** langflow-ai/langflow (MIT)

## Role

Experimental visual LLM agent graphs. **Not** for unsupervised HSE, compliance, or laboratory certificate issuance.

## Start

```bash
docker compose -f docker-compose.workflows.yml --profile langflow up -d
# UI: http://localhost:7860
```

Any production use of LLM steps in PETRUS must go through Temporal activities with mandatory human approval and full audit.
