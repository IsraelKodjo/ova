---
trigger: model_decision
description: Apply when testing, reviewing, handing off or deploying OVA changes, and when updating project evidence.
---

# Delivery rules

- Select checks according to failure impact: authorization, money, irreversible state and job recovery receive behavioral tests. Do not add tests that merely repeat implementation text.
- Use the commands in [CONTRIBUTING](../../CONTRIBUTING.md). Do not weaken checks or add empty scripts just to obtain a green result. Report environmental blockers precisely.
- A successful local check is not a deployed end-to-end test. Verify the private URL, real API request, refresh/reopen behavior, selected take and downloaded MP4 before claiming those outcomes.
- Keep the [current status](../../docs/STATUS.md) accurate. Record real results and limitations; remove stale instructions when behavior changes.
- Prepare a concrete deployable result before requesting any approval that is actually needed. Existing user authorization remains valid; these rules do not require repeated permission for fixes or read-only work.
- Document rollback for changes that alter persistent data or deployed behavior. No automatic destructive migration, force push, key rotation or paid plan change hidden in a release script.
- Keep UI text in English. Distinguish simulated and real generations, estimated and confirmed costs, observed feedback and commercial hypotheses.
