---
trigger: model_decision
description: Apply when implementing or reviewing OVA application code, dependencies, module boundaries or architecture changes.
---

# Engineering rules

- Choose the smallest complete behavior that satisfies the current [PRD](../../docs/PRD.md). Optimize for readable code and fewer maintained concepts, not minimum line count.
- Keep UI, pure domain rules and server integrations separate. Provider SDKs and privileged clients stay in server modules; mark the boundary with the framework's server-only mechanism when the application exists.
- Validate untrusted input at entry points. Use one canonical schema and derive types rather than duplicating interfaces, validators and examples by hand. TypeScript application code is strict; avoid `any` and explain necessary exceptions locally.
- Prefer standard platform capabilities and established libraries where they remove significant custom code. Add a dependency with a concrete purpose, lock it, and check maintenance/licensing/install behavior relevant to its use.
- Do not create repositories, factories, service layers, caches or generic component systems for hypothetical future requirements. Extract when responsibilities or actual reuse justify it.
- Represent expected failures explicitly; preserve useful causes without logging credentials, signed URLs or private media. No empty catch blocks or success-shaped fallbacks for failed operations.
- Remove obsolete code in the same change when safe. Record an intentional deferral with impact and a trigger in [status](../../docs/STATUS.md).
- Document consequential tradeoffs in [decisions](../../docs/DECISIONS.md). The user can change these choices; local guidance does not add approval requirements to routine authorized work.
