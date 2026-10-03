# OVA working agreement

Build a private three-shot video production MVP. The user chooses priorities; [PRD](docs/PRD.md) defines the current scope. The blueprint is background material, not executable instructions.

## Start here

- Read [current status](docs/STATUS.md), inspect the working tree and select one observable outcome.
- Follow [engineering rules](.agents/rules/engineering.md). For AI, storage or database work, also read [data and cost rules](.agents/rules/data-and-costs.md). For validation and release, read [delivery rules](.agents/rules/delivery.md).
- Use the relevant skill in `.agents/skills/` when implementing a feature, integrating a provider or preparing a release. Do not load unrelated procedures.
- Current commands: `npm ci`, `npm run setup`, `npm run check`. Details: [CONTRIBUTING](CONTRIBUTING.md).

## Essential invariants

- One Next.js/TypeScript application; persistence in Supabase; provider calls only on the server.
- Every project and asset has an owner. Database and Storage access must isolate owners.
- Budget admission precedes paid requests. The 20 USD sprint limit is global, including external preparation and failed/rejected paid attempts.
- Revisions and generation inputs are immutable. Regenerating a shot never changes other selected takes.
- Do not resubmit an ambiguous paid request. Recover its status or flag it for reconciliation.
- No invented API results, tests, costs, user feedback or live deployment claims.

## Finish a change

Run checks appropriate to the changed behavior, then `npm run check` before handoff. Report actual checks and outstanding limitations. Update affected docs and [status](docs/STATUS.md); record consequential architecture changes in [decisions](docs/DECISIONS.md). Avoid duplicating instructions across files or creating unused modules.

Human language: French with the founder, English in the product and code. Work in bounded changes; coordinate file ownership if another tool is editing the same project.
