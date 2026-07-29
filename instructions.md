# Sprint 7: Feature Flag System

**Duration:** 3 days

**Format:** Solo · timed · mandatory peer review · one mid-sprint requirement injection

**Trains:** Consistent hashing, configuration management, audit trails, SDK design (the pattern behind LaunchDarkly)

You have joined a software team where shipping a feature means shipping it to everyone at once. Deploys are all-or-nothing: the new checkout flow goes live for every user the moment it merges, and when it broke last month, the only way to turn it off was an emergency redeploy at 11pm. Marketing wants to trial features on 10% of users before committing; support wants a beta enabled for five specific customers and nobody else; and what is being tested in staging must stay off in production until someone decides otherwise. None of this is possible today, because turning a feature on and off is welded to deploying code.

Your task is to build a feature flag system — the machinery that separates deploying code from releasing features. It consists of a flag service with an API, an SDK that other applications import to ask "is this flag on for this user?", and a React admin UI for managing it all. Flags can be switched on and off globally, rolled out to a percentage of users — consistently, so the same user always gets the same answer — targeted at specific user IDs, and scoped per environment (on in staging, off in production). And because a flag flipped in production is a production change, every change is logged: who made it, what the value was before, and when.

This is a three-day, full-stack build, and it draws together disciplines you have already banked. The append-only record-keeping of Sprint 2 returns as flag history; the precedence reasoning of Sprint 5 — where an explicit deny overrides every allow — returns the moment rules compose; and the determinism you built into Sprint 3's algorithms returns as consistent hashing, the idea that turns a percentage rollout from a coin flip into a stable assignment. This is the pattern behind LaunchDarkly.

## Technical Constraints

Students must follow these constraints:

- Do not use an external feature-flag library or SaaS (LaunchDarkly, Unleash, Flagsmith, or equivalents) for the core logic. Your framework, your data store, and your language's standard hashing/cryptography module are expected.
- Do not use randomness in the evaluation path. `Math.random()` (or equivalent) per request cannot produce a consistent rollout. The bucketing decision must be computed from a hash.
- Do not store per-user flag assignments to fake consistency. The same-user-same-result guarantee comes from the hash strategy, not from remembering coin flips.
- Do not let any rule fire when a flag is off in the evaluated environment — off means off. The full evaluation order must be defined and documented.
- Do not accept an anonymous change. Every mutation to a flag carries the identity of who made it.
- Do not update or delete history entries. The flag history is append-only.
- Do not build authentication. Like Sprint 5, identity is supplied to your system; verifying it is someone else's job.
- Do not fake the admin UI's data. Every view reflects the real store through the real API.
- Do not hardcode configuration. The port, store connection, and environment set are configurable.
- Do not skip documentation — the README must explain the hash strategy.

## Functional Requirements

The requirements are grouped into eight phases. Build and test each phase before moving to the next — the phases are ordered so that the evaluation engine is correct before anything is drawn on screen, and the hardest idea (consistent bucketing) lands on a foundation that already works. (One further requirement arrives as a mid-sprint injection on day 2; see the injection notice at the end.)

### Phase 1 — The service and the flag model

#### REQ-001: Build the flag service

Build a runnable service that stores flags persistently and exposes them through a REST API, following a conventional structure that separates routing, business logic, and the data layer.

**Acceptance criteria:**
- The service starts and listens on a configurable port.
- Flags are held in a persistent store and survive a restart.
- Routes, evaluation logic, and the data layer are separated.
- Configuration (port, store connection) is read from the environment, not hardcoded.
- The code is organized so another developer can navigate it.

#### REQ-002: Define and manage flags

A flag is created once and configured over its lifetime. Expose API operations to create a flag, list all flags, and read one flag's full configuration.

**Acceptance criteria:**
- A flag can be created with a unique key and a human-readable description.
- Creating a flag with a duplicate key is rejected with a structured error.
- All flags can be listed, and a single flag's configuration can be read.
- A newly created flag starts off — a flag never launches a feature by accident.
- Every mutating request carries the identity of the actor making the change.

#### REQ-003: Boolean flags — on/off globally

The simplest capability from the brief: a flag can be switched on or off for everyone, and applications can ask the service for the answer.

**Acceptance criteria:**
- A flag can be switched on and off through the API.
- An evaluation endpoint answers whether a flag is on for a given user (e.g. `GET /evaluate?flag=...&user=...`).
- When a flag is on with no other rules configured, every user receives on.
- When a flag is off, every user receives off.
- Evaluating a flag that does not exist returns a documented answer (off, with a clear reason), not a crash.

### Phase 2 — Targeting and the evaluation order

#### REQ-004: User targeting

Specific user IDs can be granted a flag directly — the beta-customers case.

**Acceptance criteria:**
- User IDs can be added to and removed from a flag's targeting list through the API.
- A targeted user receives on when the flag is on, regardless of any percentage rollout.
- A user not on the list is unaffected by it.
- Targeting changes take effect on subsequent evaluations without a restart.
- The targeting list is readable through the API.

#### REQ-005: Define the evaluation order

The brief's capabilities — on/off, targeting, rollout — must compose into one deterministic decision. Define the order in which rules are consulted, implement it exactly, and document it. The required precedence:

1. Flag off in the evaluated environment → off. Targeting and rollout are never consulted.
2. Flag on and the user is targeted → on.
3. Flag on and a percentage rollout is configured → the hash decides (Phase 3).
4. Flag on with no rollout configured → on for everyone.

**Acceptance criteria:**
- An off flag returns off even for a targeted user — off beats targeting and rollout.
- A targeted user receives on even when the rollout percentage would exclude them.
- A non-targeted user falls through to the rollout when one is configured.
- The evaluation response is structured: it carries the flag key, the decision, and the reason (which rule decided).
- The full evaluation order is documented in the README.

### Phase 3 — Consistent percentage rollout

#### REQ-006: Percentage rollout with consistent hashing

A flag can be rolled out to a percentage of users. The assignment must be consistent: the same user gets the same result on every request, across restarts, with nothing stored per user. Compute a bucket for each user by hashing the user ID together with the flag key, and compare it against the configured percentage.

**Acceptance criteria:**
- A rollout percentage (0–100) can be configured on a flag.
- The same user receives the same result on every evaluation, including after a service restart.
- The bucketing is computed from a hash of the user ID and the flag key — no per-user assignment is stored, and no randomness is used.
- Two different flags at the same percentage select different user sets — a user's bucket for one flag does not determine their bucket for another.
- Raising the percentage only adds users: everyone who had the flag at 20% still has it at 30%.
- At 0% no user receives the flag through the rollout; at 100% every user does.
- Across a large simulated population, the proportion receiving the flag approximates the configured percentage.

### Phase 4 — Environment scoping

#### REQ-007: Environment-scoped configuration

A flag's state is per environment: on in staging, off in production, with each environment's configuration independent.

**Acceptance criteria:**
- The service supports multiple named environments — at minimum staging and production.
- A flag's on/off state, targeting list, and rollout percentage are configured per environment.
- Every evaluation names the environment it is asking about.
- Changing a flag's configuration in one environment never affects another — on in staging, off in production is demonstrable on one flag.
- The environment set is configurable, not hardcoded into the logic.

### Phase 5 — Flag history

#### REQ-008: Append-only flag history

A flag flipped in production is a production change. Every change to every flag is logged: who made it, what the value was before, and when — the audit discipline of Sprint 2 applied to configuration.

**Acceptance criteria:**
- Every change — creating a flag, switching it on or off, editing the targeting list, changing the rollout percentage — produces a history entry.
- Each entry records the actor, the timestamp, what changed, the value before the change, and the value after.
- A flag's history is readable through the API in chronological order.
- History entries can never be updated or deleted — the history is append-only.
- The history distinguishes which environment a change applied to.

### Phase 6 — The SDK

#### REQ-009: Build the SDK

Other applications do not call your REST API by hand — they import your SDK. Build a small client library that wraps evaluation behind a clean interface.

**Acceptance criteria:**
- The SDK can be imported into another application.
- It is initialized once with the service location and the environment it runs in.
- It exposes a simple evaluation call — e.g. `isEnabled(flagKey, userId)` — returning the service's decision.
- When the flag service is unreachable or the flag does not exist, the SDK returns a documented safe default (supplied by the caller or off) rather than throwing into the host application.
- SDK usage — initialization, evaluation, and the fallback behavior — is documented in the README.

### Phase 7 — The React admin UI

#### REQ-010: Build the React admin UI

One screen set where the team manages every flag, backed entirely by the real API.

**Acceptance criteria:**
- All flags are listed with their per-environment state visible.
- A flag can be created from the UI.
- A flag can be switched on/off per environment, its rollout percentage edited, and its targeting list managed from the UI.
- A flag's history is viewable from the UI, showing who changed what, and when.
- Every view reflects the real store through the real API — no mocked data.

### Phase 8 — Tests and documentation

#### REQ-011: Consistent rollout and edge-case tests

The consistency claims are proven, not asserted. Counts are per feature: floored where the case space is open-ended, enumerated where it is finite.

**Acceptance criteria:**
- The evaluation order is tested across its finite case set: off flag with a targeted user, targeted user versus an excluding rollout, fall-through to the rollout, plain on, unknown flag.
- The consistent rollout suite proves: the same user gets the same result across many repeated evaluations and a restart; two flags at the same percentage select different users; raising the percentage retains every previously included user; 0% and 100% behave exactly; and across a large simulated population the included proportion approximates the configured percentage within a stated tolerance.
- Targeting has at least 5 edge-case tests (adding, removing, and interaction with the rollout).
- Environment scoping is tested for independence: a change in one environment is proven not to leak into another.
- Flag history has at least 5 edge-case tests, including one proving entries cannot be altered.
- The SDK is tested for both the happy path and the unreachable-service fallback.
- Tests run from a documented command.

#### REQ-012: Provide a README.md

Create a README.md written for another developer, not for the instructor.

**Acceptance criteria:**
- The README explains what the system does and how to configure and run the service, the admin UI, and the tests.
- It documents the flag model, the environments, and the full evaluation order.
- It explains the hash strategy: what is hashed, why the flag key is part of the input, and why this makes rollouts consistent.
- It documents SDK usage, including the fallback behavior.
- It includes at least 3 usage examples with requests and responses.

## Requirement Injection (Day 2)

On the announced day mid-sprint, one requirement change will be revealed in the LMS. You adapt the working system to it without restarting your design. It is part of the deliverable and it is graded — 10% of the total, as the grading table shows. That is all you get to know in advance.

## Suggested Build Order

You are building a service, an SDK, and a UI in three days, so follow this path. Build and test each phase before starting the next.

1. **Model and boolean flags first (Phase 1).** Get the service storing flags and evaluate answering on/off for a single environment. A created flag starts off; switching it on flips the answer. This is the walking skeleton — everything else hangs off it.
2. **Targeting, then write the evaluation order down (Phase 2).** Add the targeting list, then define the precedence explicitly in code and in the README draft. Deciding the order now, before the rollout exists, is what stops Phase 3 from becoming spaghetti.
3. **The hash (Phase 3).** This is the sprint's defining idea, so give it its own sitting. Hash the user ID with the flag key, map it to a bucket, compare against the percentage. Prove determinism first (same user, same answer, every time), then independence across flags, then the distribution across a simulated population.
4. **Environments (Phase 4).** Lift the flag configuration to per-environment. The staging-on/production-off demonstration is your checkpoint.
5. **History before the UI (Phase 5).** Wire the append-only log into every write path now, so that by the time the admin UI exists, every change it makes is already being recorded — retrofitting history after the UI means auditing your own UI for missed paths.
6. **The SDK (Phase 6).** Keep it thin: initialize, evaluate, fall back safely when the service is gone. It wraps the API; it does not re-implement evaluation.
7. **The admin UI (Phase 7).** React views over the real API: list, create, configure, history.
8. **When the injection lands on day 2.** Read it carefully and adapt the working system without restarting your design — the sprint format's standing rule. A system with a cleanly separated evaluation path and history wired into every write absorbs change far more gracefully than a tangle does.
9. **Tests and README throughout (Phase 8).** The consistency suite in particular should exist by the end of Phase 3 — it is the proof that the sprint's central idea works.

## README.md Must Include

The README must include the following sections:

```
# Feature Flag System

## What This System Does
## Setup & Configuration
## Running the Service
## Running the Admin UI
## Running Tests
## The Flag Model & Environments
## Evaluating a Flag
## The Evaluation Order
## Percentage Rollouts & The Hash Strategy
## User Targeting
## Flag History
## Using the SDK
## Known Limitations
```

*(The day-2 injection will add one section of its own — you will know it when you see it.)*

## Grading Criteria

| Area | Weight |
|---|---|
| Flag evaluation correctness (boolean state, targeting, precedence) | 20% |
| Consistent percentage rollout (hash strategy) | 15% |
| Environment scoping | 10% |
| Flag history (who, what before, when) | 10% |
| Day-2 injection (revealed mid-sprint) | 10% |
| SDK design | 10% |
| React admin UI completeness | 10% |
| Consistency and edge-case testing | 10% |
| README documentation and code organization | 5% |

## Assessment Questions

During review, students should be able to answer:

1. Why must the same user get the same rollout result on every request? What would a support ticket look like if the answer flipped between page loads?
2. What exactly goes into your rollout hash, and why must the flag key be part of the input rather than hashing the user ID alone?
3. You raise a rollout from 20% to 30%. Which users gain the flag, and what happens to the users who already had it? Why does your hash strategy guarantee that?
4. Walk through the complete evaluation order for one request — environment state, targeting, rollout, default. Why that order and not another?
5. Why does a newly created flag start off? What could go wrong if it didn't?
6. How would another team add a brand-new flag for their feature — what do they touch, and what don't they touch?
7. Where does the environment enter evaluation, and what stops a staging configuration from ever affecting a production user?
8. Using your flag history, answer: "who changed the rollout percentage in production, and what was it before?" Where does that answer come from?
9. What does your SDK return when the flag service is unreachable, and why is that the right behavior for the application that imported it?
10. How do your consistency tests prove the rollout is deterministic and approximately matches the configured percentage — without being flaky?

## Requirements

### REQ-001 — Build the flag service
**Functional · Normal**

A runnable service that stores flags persistently and exposes them through a REST API.

Done when:
- the service starts and listens on a configurable port
- flags live in a persistent store and survive a restart
- routes, evaluation logic, and the data layer are separated
- configuration (port, store connection) comes from the environment, not hardcoded
- another developer can navigate the code

### REQ-002 — Define and manage flags
**Functional · Normal**

A flag is created once and configured over its lifetime, through the API.

Done when:
- a flag is created with a unique key and a description
- a duplicate key is rejected with a structured error
- all flags can be listed; one flag's full configuration can be read
- a newly created flag starts off — a flag never launches a feature by accident
- every mutating request carries the identity of the actor making the change

### REQ-003 — Boolean flags — on/off globally
**Functional · High**

A flag can be switched on or off for everyone, and applications can ask for the answer.

Done when:
- a flag can be switched on and off through the API
- an evaluation endpoint answers whether a flag is on for a given user
- on with no other rules → every user receives on
- off → every user receives off
- evaluating a nonexistent flag returns a documented off-with-reason, not a crash

### REQ-004 — User targeting
**Functional · High**

Specific user IDs can be granted a flag directly — the beta-customers case.

Done when:
- user IDs can be added to and removed from a flag's targeting list via the API
- a targeted user receives on when the flag is on, regardless of any percentage rollout
- a user not on the list is unaffected by it
- targeting changes take effect on subsequent evaluations without a restart
- the targeting list is readable via the API

### REQ-005 — Define the evaluation order
**Functional · Critical**

On/off, targeting, and rollout must compose into one deterministic decision, in this order: flag off in the evaluated environment → off (nothing else consulted); flag on and user targeted → on; flag on with a rollout configured → the hash decides; flag on with no rollout → on for everyone.

Done when:
- an off flag returns off even for a targeted user — off beats targeting and rollout
- a targeted user receives on even when the rollout would exclude them
- a non-targeted user falls through to the rollout when one is configured
- the evaluation response is structured: flag key, decision, and the reason (which rule decided)
- the full evaluation order is documented in the README

### REQ-006 — Percentage rollout with consistent hashing
**Functional · Critical**

A flag rolls out to a percentage of users, consistently: same user, same result, on every request, across restarts, with nothing stored per user. The bucket is computed by hashing the user ID together with the flag key.

Done when:
- a rollout percentage (0–100) can be configured on a flag
- the same user gets the same result on every evaluation, including after a restart
- bucketing is computed from a hash of user ID + flag key — no stored assignments, no randomness
- two flags at the same percentage select different user sets
- raising the percentage only adds users — everyone in at 20% is still in at 30%
- 0% admits nobody through the rollout; 100% admits everyone
- across a large simulated population, the included proportion approximates the configured percentage

### REQ-007 — Environment-scoped configuration
**Functional · High**

A flag's state is per environment: on in staging, off in production, each environment independent.

Done when:
- multiple named environments are supported — at minimum staging and production
- on/off state, targeting list, and rollout percentage are configured per environment
- every evaluation names the environment it is asking about
- changing one environment never affects another — staging-on/production-off demonstrable on one flag
- the environment set is configurable, not hardcoded

### REQ-008 — Append-only flag history
**Functional · High**

A flag flipped in production is a production change. Every change is logged: who made it, what the value was before, and when — Sprint 2's audit discipline applied to configuration.

Done when:
- every change — creating a flag, switching it on/off, editing targeting, changing the rollout — produces a history entry
- each entry records actor, timestamp, what changed, the value before, and the value after
- a flag's history is readable via the API in chronological order
- history entries can never be updated or deleted — append-only
- the history distinguishes which environment a change applied to

### REQ-009 — Build the SDK
**Functional · High**

Other applications import the SDK rather than calling the REST API by hand.

Done when:
- the SDK can be imported into another application
- it initializes once with the service location and its environment
- it exposes a simple evaluation call (e.g. `isEnabled(flagKey, userId)`) returning the service's decision
- when the service is unreachable or the flag is unknown, it returns a documented safe default — never throws into the host app
- initialization, evaluation, and fallback are documented in the README

### REQ-010 — Build the React admin UI
**Functional · High**

One screen set where the team manages every flag, backed entirely by the real API.

Done when:
- all flags are listed with per-environment state visible
- a flag can be created from the UI
- on/off per environment, rollout percentage, and targeting are all editable from the UI
- a flag's history is viewable — who changed what, and when
- every view reflects the real store through the real API — no mocked data

### REQ-011 — Consistent rollout and edge-case tests
**Testing · High**

Consistency claims proven, not asserted. Counts are per feature: floored where open-ended, enumerated where finite.

Done when:
- the evaluation order is tested across its finite case set: off flag + targeted user; targeted vs excluding rollout; fall-through to rollout; plain on; unknown flag
- the consistent rollout suite proves: same user/same result across repeats and a restart; per-flag independence; raising the percentage retains everyone; 0% and 100% exact; distribution ≈ the configured percentage within a stated tolerance
- targeting: ≥5 edge cases (add, remove, interaction with rollout)
- environment scoping: independence proven — a change in one environment does not leak into another
- flag history: ≥5 edge cases, including one proving entries cannot be altered
- the SDK: happy path plus the unreachable-service fallback
- tests run from a documented command

### REQ-012 — Provide a README.md
**Documentation · Normal**

Written for another developer, not the instructor.

Done when:
- it explains the system and how to run the service, the admin UI, and the tests
- it documents the flag model, the environments, and the full evaluation order
- it explains the hash strategy: what is hashed, why the flag key is part of the input, why this makes rollouts consistent
- it documents SDK usage including the fallback behavior
- it includes ≥3 usage examples with requests and responses

### EXT-001 — The kill switch
**Functional · Normal · Injected**

A rolled-out feature is corrupting data. Right now. Users in the 40% bucket are hitting it, five targeted beta customers are hitting it, and it is enabled in two environments. Turning it off rule-by-rule, environment-by-environment, is too slow and too error-prone at 2am. The system needs one switch that stops everything: any flag can be globally force-disabled, regardless of all rules.

Done when:
- every flag has a kill switch engageable through the API
- engaged, it forces the flag off for every user, in every environment — overriding on/off state, targeting, and rollout
- the override takes effect on subsequent evaluations immediately, no restart
- engaging it requires an actor identity and is recorded in the flag's history
- an engaged kill switch is clearly visible via the API and in the admin UI

### EXT-002 — Release the switch, and document why it overrides everything
**Functional · Normal · Injected**

The kill switch is an override, not an editor: it silences the flag's rules without destroying them.

Done when:
- releasing the switch restores the flag's prior behavior exactly — state, targeting, and rollout were never modified
- releasing requires an actor identity and is recorded in the history
- while engaged, the evaluation response's reason names the kill switch as the deciding rule
- the README documents why the kill switch must override everything — including explicit targeting — and what would go wrong at 2am if it didn't