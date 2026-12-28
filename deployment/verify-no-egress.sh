#!/usr/bin/env bash
# Run inside a customer-controlled test environment. This verifies the app container
# has no successful outbound network path when attached to a Docker internal network.
set -Eeuo pipefail
NETWORK="petrus-egress-test"
docker network rm "$NETWORK" >/dev/null 2>&1 || true
docker network create --internal "$NETWORK" >/dev/null
trap 'docker network rm "$NETWORK" >/dev/null 2>&1 || true' EXIT
docker run --rm --network "$NETWORK" alpine:3.20 sh -c 'if wget -q -T 3 -O /dev/null https://example.com; then echo "FAIL: outbound request succeeded"; exit 1; else echo "PASS: outbound request blocked"; fi'
