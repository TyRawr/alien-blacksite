# Persistence System

Status: Deferred until Phase 4

## Technology

Supabase PostgreSQL and Supabase Auth.

## Planned Persistent Data

- Character progression
- Owned equipment
- Weapon attachments
- Skill allocation
- Cosmetic unlocks
- Achievements
- Expedition history
- Active expedition checkpoints
- Subscription entitlements

## Constraints

- No database calls in the real-time simulation loop.
- Validate ownership and subscription status server-side.
- Enforce Row Level Security.
- Never expose service-role credentials to the client.
- Version save schemas.
- Use revision checks for concurrent save updates.
- Make reward commits transactional and idempotent.

## Security Limitation

Client-side gameplay cannot provide comprehensive
anti-cheat guarantees.

Public competitive systems are outside initial scope.

## Implementation

Deferred.
