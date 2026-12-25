---
name: plan-workflow
description: Generic 3-step planning workflow for exploring feasibility, grilling requirements with the user, and locking versioned plans in plan/. Use before implementing any new feature, phase, or architectural change.
---

# Planning Workflow

Follow these three steps strictly before writing implementation code for any feature, phase, or architectural change.

## 1. Explore & Prove

- Audit `AGENTS.md` first so all repository rules, build guidelines, and architectural constraints govern the plan.
- Research feasibility, hosting/runtime constraints (e.g., zero-build static ES Modules on GitHub Pages), and technical approach first.
- Inspect existing code, `docs/`, and `plan/archive/` to understand current patterns and constraints.
- Gather concrete evidence (prototypes, measurements, or verified API/browser behavior) before locking any spec or design.

## 2. Grill with Questions

- Ask the user clarifying questions on all open requirements, edge cases, UX details, and tradeoffs.
- Never build a plan on assumptions or choose user preferences silently.
- Present concrete options with a recommended default when helpful, and wait for user confirmation before locking the spec.

## 3. Lock & Save Plan

- Decide target code directories (e.g., `src/`, `styles/`, `docs/`) and the plan directory (`plan/`).
- Save the locked spec/plan to `plan/` using versioned naming: `plan_v001.md` (`001` = `0.0.1`).
- **Versioning:**
  - Bump the lower digit (`v002`, `v003`, ...) for minor features, phases, or updates.
  - Bump the higher digit (`v100`) for the first launch and GitHub commit.
- Include a top-level status line in the plan file (e.g., `Status: Locked — Ready for Build`) so the build workflow can update and archive it upon completion.
- If the plan implements any item from `docs/parked_improvements.md`, explicitly note the parked improvement item(s) in the plan.
