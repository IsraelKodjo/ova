---
name: ova-release
description: Prepare and verify an OVA private deployment or PearX demonstration using actual product evidence and a recovery plan. Use for releases and final demo checks, not ordinary UI edits.
---

# Release OVA privately

Read [delivery rules](../../rules/delivery.md), [status](../../../docs/STATUS.md) and the acceptance criteria in the [PRD](../../../docs/PRD.md). Identify what is actually complete before claiming a release.

Run `npm run check` and review configuration without printing secrets. Verify database migrations and any recovery procedure against the target environment. Use an authorized hosting plan; do not silently enable a subscription or paid upgrade.

On the deployed private URL, test two-owner isolation, project persistence, one real generation, close/reopen recovery, selective regeneration and export of the selected versions. Account for the cost of this validation; reuse existing verified artifacts where a new paid request adds no evidence.

For PearX, follow the [demo script](../../../docs/DEMO.md). Preserve elapsed generation time and real attempts. Identify time cuts and pre-generated outputs honestly. A presentation edited externally does not satisfy the product's export requirement.

Update status with URL, version, checks, limits and rollback/recovery instructions. Request only authorization that is missing for the concrete action; the skill adds no separate approval step to already authorized work.
