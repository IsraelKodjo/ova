---
trigger: model_decision
description: Apply when changing OVA database access, authentication, storage, AI calls, generation jobs, cost tracking or exports.
---

# Data and cost rules

Use the [architecture contract](../../docs/ARCHITECTURE.md) for the full lifecycle. Protect these invariants:

- Resolve ownership from the authenticated session. Enforce database and Storage isolation, and ensure every referenced shot, revision and asset belongs to the same project.
- Keep historical revisions and generation snapshots immutable. Store asset IDs and private object paths; generate temporary access URLs when needed.
- Reserve a conservative cost atomically before every paid request. Count all users against the same sprint budget, including rejected takes and externally prepared references.
- Deduplicate client submissions by key and payload. An ambiguous network outcome is not permission to repeat a paid request; retain its reservation until reconciliation.
- Keep provider calls short: submit, persist the request ID, return. Resume status/result retrieval from durable state. Retrying media persistence must never regenerate the clip.
- A provider reporting completion is not enough to mark success. Validate and persist its usable output first. Exports capture exactly the three explicitly selected versions.
- Validate file type, size and ownership. Remote copies validate origin and redirect destinations; never fetch arbitrary URLs supplied by a model or browser.
- Version database migrations and check compatibility and recovery on existing data. Test RLS with two owners and concurrent budget admission before calling that implementation complete.
