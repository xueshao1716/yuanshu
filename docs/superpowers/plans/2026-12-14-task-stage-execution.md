# Long-task stage execution Implementation Plan

> **For agentic workers:** Use executing-plans inline. Steps use checkboxes for tracking.

**Goal:** Verify each required delivery and recover individual failed stages in a background run.

**Architecture:** Reuse the unified chat loop, run checkpoints, and objective artifact checks. Keep the plan and evidence separate from provider conversation history.

**Tech Stack:** Node.js ES modules, node:test, existing run store and unified tool dispatcher.

---

- [x] Add `tests/unit/task-stage-execution.test.mjs` using a temporary workspace and real files. Run it to establish the red baseline for required outputs, local retries, and changed artifacts.
- [x] Implement `engine/task-stage-plan.mjs` to validate bounded plans and canonical paths, and `engine/task-stage-execution.mjs` to bind file evidence to the current stage and resume safely. Run the new tests to green.
- [x] Add a background unified-chat test using a local streaming fixture. Connect plan and stage completion controls through `engine/unified-chat.mjs`, checkpoint updates through `engine/run-store.mjs`, and final verification through `server.mjs`. Verify normal chat and read-only paths.
- [ ] Run isolated `npm run verify`, check the release diff and both remotes, then fast-forward and push. Verify the running service separately.
