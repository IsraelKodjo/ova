---
name: ova-deliver-change
description: Implement or fix one OVA product behavior through a bounded change with relevant validation and an accurate handoff. Use for feature and bug work, not for generating strategy documents.
---

# Deliver an OVA change

Read [status](../../../docs/STATUS.md), the relevant [PRD criterion](../../../docs/PRD.md) and [engineering rules](../../rules/engineering.md). Inspect existing code and current modifications before choosing what to touch.

Define the observable result and the failure most worth testing. Implement the smallest complete path through UI, validation, state and integration where needed; reuse an existing path before adding another layer. Coordinate file ownership when a second tool is active.

For data or paid operations, apply [data and cost rules](../../rules/data-and-costs.md). Do not treat a green mock as provider validation. Add a regression check for a substantive reproducible defect; skip artificial tests for copy-only changes.

Run the relevant checks and `npm run check`. Review the diff for unused code, accidental files and changed contracts. Update the affected docs and status. Report what changed, the actual verification and what remains unverified; avoid a chronological tool log.
