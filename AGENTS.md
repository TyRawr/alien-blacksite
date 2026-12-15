# BLACKSITE - Agent Instructions

## Project Overview

BLACKSITE is a single-player, isometric, science-fiction
roguelite RPG shooter with Energy-based sprinting. Procedural environments,
equipment customization and persistent progression are planned.

## Required Reading

Before implementing a ticket, read:

- docs/PROJECT_STATUS.md
- docs/ARCHITECTURE.md
- docs/ROADMAP.md
- The assigned development ticket
- Relevant documentation under docs/systems/

Consult docs/GAME_DESIGN.md when gameplay requirements are unclear.

Do not load unrelated documentation or source files unnecessarily.

## Architectural Principles

- Use TypeScript with strict type checking.
- Separate game simulation from rendering.
- Keep gameplay content data-driven.
- Avoid premature abstractions.
- Prefer small, independently testable systems.
- Do not introduce dependencies without justification.
- Keep real-time gameplay client-side.
- Preserve one shared 60 Hz fixed simulation step for all gameplay.
- Apply sprint to player movement speed only. Follow docs/systems/ENERGY.md.
- Multiplayer is a future possibility. Do not add networking infrastructure
  or dependencies for it without a separate approved task.
- Do not introduce backend calls into the game loop.
- Preserve deterministic procedural generation.
- Prefer established engines and libraries over custom general-purpose
  systems. Use Babylon.js capabilities first. Follow ADR-002 and the
  physics, traversal, aiming and floor generation specifications for
  future work. Rapier 3D requires a successful proof of concept.

## Scope Management

Implement only the assigned ticket.

Do not implement unrelated features, perform large-scale
refactoring, or change architectural decisions without approval.

The initial milestone is a playable combat prototype.

Authentication, Supabase, subscriptions, advanced inventory,
and persistent progression are explicitly deferred.

## Security

- Never expose secrets or credentials.
- Never commit .env files containing secrets.
- Do not access directories outside the project without approval.
- Do not install global dependencies without approval.
- Do not execute privileged commands.
- Do not push to remote repositories without approval.
- Treat existing sandbox permissions as authoritative.

## Completion Report

Every completed ticket must include:

- Summary of implementation
- Files created or modified
- Tests executed
- Test results
- Acceptance criteria status
- Known limitations
- Required human validation
- Recommended next ticket

## Version Control Policy

Git is authoritative. Preserve all uncommitted work and never rewrite
history. Create checkpoint tags before significant migrations when requested.
Only after human validation and approval, stage and commit the scoped
ticket changes with the ticket ID in the message. Exclude secrets, environment
variables, dependencies and generated artifacts. Never push automatically.

## Documentation and Ticket Lifecycle Policy

### Before starting

Run git status, complete the required reading and review relevant code and
ADRs. Confirm dependencies and resolve discrepancies within scope. Determine
the approved design from evidence. Report unresolved conflicts and never
assume unapproved behavior defines the design.

Move the assigned ticket to in-progress/, set In Progress and identify it
in docs/PROJECT_STATUS.md.

### Implementation and documentation

Implement the smallest complete solution. Add or update relevant tests.
Record new issues in the ticket or project status without expanding scope.
Never silently change approved requirements.

Maintain documentation on every ticket. Make concise, targeted edits without
duplicating authoritative information. Distinguish plans, implementation and
validation. Update affected system contracts. Record significant architectural
decisions in docs/decisions/ as ADRs and omit ordinary implementation details.
Update ARCHITECTURE.md for architecture changes, GAME_DESIGN.md for design
changes, ROADMAP.md for milestones or priorities and README.md for setup
or usage changes only.

### Review and approval

1. Check acceptance criteria. Run applicable tests, lint, type checks and
   production builds. Update the completion report, system docs and handoff.
2. Keep the ticket in in-progress/ as Awaiting Human Validation. Give explicit
   validation instructions and stop for human approval.
3. If validation fails, record the issue, return to In Progress in the same
   directory, fix within scope and repeat automated checks and human review.
4. After approval, record human results, mark Complete and move to completed/.
   Update the handoff and applicable roadmap indicators. Verify documentation
   against implementation and follow the version control policy. Recommend
   the next ticket and wait for authorization to start it.

### History and backlog

Use one file, unique immutable ID and one current status per ticket.
Keep unstarted work in backlog/, active or awaiting-validation work in
in-progress/ and human-approved work in completed/. Preserve original
reports, decisions and approvals. A new ticket or explicitly authorized
revision can supersede completed work. Record revisions separately from
history and track the outstanding work’s status without inheriting approval.
Keep future proposals on the roadmap until ready to specify.

### Project handoff

Keep docs/PROJECT_STATUS.md concise. Include phase, approved milestone,
active and most recently completed tickets, implemented capabilities,
pending validation, blockers, significant debt and recommended next ticket.
Use it as the primary handoff. Leave history in tickets, ADRs and Git.
Avoid repeatedly loading completed tickets.
