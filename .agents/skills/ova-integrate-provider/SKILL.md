---
name: ova-integrate-provider
description: Integrate or change OVA Gemini/fal provider calls, capability mappings, asynchronous job handling and cost admission. Use when adding a model or debugging generation lifecycle failures.
---

# Integrate an OVA provider

Read the [architecture](../../../docs/ARCHITECTURE.md), [sprint budget](../../../docs/SPRINT.md) and [data rules](../../rules/data-and-costs.md). Consult the exact endpoint's current official documentation; do not assume models behind the same gateway have identical payloads or controls.

Verify model availability, accepted inputs/durations, price, output retention and failure semantics. Map them to the existing provider boundary. Keep the endpoint and permitted parameters server-controlled; never expose a generic provider proxy.

Use the smallest authorized real request inside the available budget. Reserve its cost, persist its request ID and retrieve the same request after restarting the caller. If access is unavailable, validate the adapter locally and explicitly leave the real-call milestone pending.

Exercise the meaningful failure paths: duplicate submission, uncertain request outcome, provider failure and repeated result persistence. Do not retry a possibly charged generation to hide an error. Reconcile estimates with actual usage when available.

Record the exact model, capability limitations and observed evidence. Retain only the adapter and tests needed by the product; remove temporary benchmark code when its result has been captured.
