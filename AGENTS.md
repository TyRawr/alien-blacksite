# BLACKSITE - Agent Instructions

## Project Overview

BLACKSITE is a single-player, isometric, science-fiction
roguelite RPG shooter with Energy-based sprinting. Procedural environments,
equipment customization and persistent progression are planned.

## Context Management

Prioritize gameplay implementation. Start with the assigned ticket and
docs/PROJECT_STATUS.md. Read only relevant code and sections of the
architecture, roadmap, system specs and ADRs. Consult docs/GAME_DESIGN.md
when gameplay requirements are unclear. Avoid repeated repository scans
without a concrete reason. Keep routine updates brief and do not add
project management infrastructure.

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

## Version Control Policy

Git is the authoritative version history. A session typically spans one
five-hour Codex usage window or ends at an earlier natural stopping point.
Approved tickets may accumulate uncommitted. A dirty working tree is
expected and does not block development. Preserve all user modifications.
Never discard uncommitted work or rewrite history.

Never commit or push automatically. Ticket approval permits completion
without a commit. Create intermediate checkpoints before significant
architectural migrations or high-risk changes only when authorized.
Exclude secrets, environment variables, dependencies and generated
build artifacts from commits.

## Ticket Workflow and Validation

1. Check Git status and dependencies. Resolve discrepancies within scope
   using approved design evidence. Report unresolved conflicts.
2. Move the assigned ticket to in-progress/, set In Progress and identify
   it in docs/PROJECT_STATUS.md. Implement the smallest complete solution.
   Record new issues without expanding scope or changing approved requirements.
3. Add or update relevant tests and check acceptance criteria. Run only
   tests for affected systems and their directly affected interactions.
   Pass relevant test paths to `npm test --` as shown in README.md.
   Skip automated tests for documentation-only changes. Reserve the full
   suite (`npm test` without filters) for larger builds that integrate
   changes across multiple systems. Scope lint,
   type checks and builds to the work. Routine tickets require no full
   repository audit or commit.
4. Keep the ticket in in-progress/ as Awaiting Human Validation. Briefly
   record changes, affected files, test results, acceptance status and
   limitations. Give human validation steps where applicable and stop
   for approval.
5. If validation fails, record the issue, return to In Progress, fix within
   scope and repeat relevant checks and human review.
6. After human approval, record the outcome, mark Complete and move to
   completed/. Update the handoff, recommend the next ticket and wait
   for authorization to start it.

## Documentation and Ticket History

Keep one file, one immutable unique ID and one current status per ticket.
Keep unstarted tickets in backlog/. Preserve historical reports, decisions
and approvals. Track authorized revisions separately from history using
the outstanding work’s status. Prior approval does not cover revisions.

Keep docs/PROJECT_STATUS.md concise and current for session recovery.
Include phase, approved milestone, active and latest completed tickets,
capabilities, pending validation, blockers, significant debt and next ticket.

Distinguish plans, implementation and validation. Update system docs only
for meaningful behavior, requirement or architecture changes. Leave
unchanged material alone. Record significant architectural decisions in
docs/decisions/. Update architecture, design, roadmap and setup documents
only when their subjects change. Keep future proposals on the roadmap
until ready to specify.

## Session End

1. Apply the same validation scope to accumulated session changes.
   Do not run the full suite solely because a session is ending.
2. Reconcile ticket statuses and docs/PROJECT_STATUS.md. Review accumulated
   changes and report validation results and unresolved issues.
3. Request human approval for one session checkpoint. After explicit
   approval, stage the reviewed changes and create a single commit.
   Pushing requires separate approval.
