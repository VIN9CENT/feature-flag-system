# Feature Flag System

## What This System Does

This project implements a lightweight feature flag platform with three parts:

- a persistent flag service API
- a small SDK for application integration
- a React admin UI for managing flags in real time

Flags support environment-scoped on/off state, user targeting, and percentage rollouts. Every change is logged in append-only history so production changes remain auditable.

## Setup & Configuration

Install dependencies from the repository root:

```bash
npm install
```

Configuration is read from environment variables when available, and the service also loads a root-level .env file automatically. The service defaults to:

- port: 3000
- host: 127.0.0.1
- environments: staging, production
- store file: ./data/flags.json

You can override them with either the .env file or shell exports:

```bash
HOST=127.0.0.1 PORT=3000 ENVIRONMENTS=staging,production STORE_FILE=./data/flags.json
```

The default JSON store is persistent and survives service restarts. PostgreSQL can be enabled with:

```bash
USE_DATABASE=true DATABASE_URL=postgresql://postgres:postgres@localhost:5432/feature_flags
```

## Running the Service

Start the service from the repository root:

```bash
npm run dev:service
```

To use PostgreSQL instead of the default in-memory store, start a local database first:

```bash
npm run db:start
```

Then run the service with:

```bash
USE_DATABASE=true DATABASE_URL=postgresql://postgres:postgres@localhost:5432/feature_flags npm run dev:service
```

The API exposes:

- GET /flags
- POST /flags
- GET /flags/:key
- PATCH /flags/:key/state
- PATCH /flags/:key/rollout
- POST /flags/:key/targeting
- DELETE /flags/:key/targeting/:userId?environment=staging
- GET /flags/:key/history
- GET /evaluate

## Running the Admin UI

From the repository root, start the Vite UI:

```bash
npm run dev:ui
```

The UI expects the service to be running on http://localhost:3000 unless you override VITE_FLAG_SERVICE_URL.

## Running Tests

Run the full test suite:

```bash
npm test
```

## The Flag Model & Environments

Each flag has:

- a unique key
- a description
- per-environment configuration
- append-only history

Flag keys must be unique and may contain letters, numbers, dots, dashes, and underscores. New flags start disabled in every configured environment.

The built-in environments are staging and production, and the list is configurable through the environment variables.

Every write request must include `x-actor-id`. The system records identity supplied by the caller; it does not authenticate it.

## Evaluating a Flag

Evaluate a flag by sending a request such as:

```bash
curl "http://localhost:3000/evaluate?flag=checkout-redesign&user=user-123&environment=staging"
```

Example response:

```json
{
  "flag": "checkout-redesign",
  "enabled": true,
  "reason": "targeting",
  "environment": "staging"
}
```

## The Evaluation Order

Evaluation is deterministic and follows this order:

1. If the flag is disabled in the requested environment, the result is off.
2. If the user is explicitly targeted, the result is on.
3. If rollout is configured, the hash-based rollout decides the result.
4. If none of the above apply, the flag defaults to on.

Unknown flags and unknown environments evaluate to `enabled: false` with a structured reason instead of throwing.

## Percentage Rollouts & The Hash Strategy

Rollouts use a deterministic hash of the user ID and the flag key. This ensures:

- the same user always gets the same outcome for the same flag
- the same user can receive different outcomes for different flags
- no per-user storage is needed

The rollout bucket is computed using SHA-256 and compared against the configured percentage.

More precisely, the service hashes `${userId}:${flagKey}`, converts the first 32 bits of the digest into a stable bucket from 0 to 1, then compares that bucket with the configured rollout percentage. Including the flag key means two flags at 50% do not always choose exactly the same users.

## User Targeting

Targeting is managed per environment and is checked before rollout. A targeted user receives the flag even if the rollout would otherwise exclude them.

Add a target with `POST /flags/:key/targeting` and remove one with `DELETE /flags/:key/targeting/:userId?environment=staging`.

## Flag History

Every mutation produces a history entry with:

- the actor
- the environment
- the timestamp
- the change name
- the previous value
- the new value

History is append-only and is exposed through the history endpoint.

There are no update or delete endpoints for history entries.

## Using the SDK

The SDK is a thin wrapper around the service endpoint.

```ts
import { FlagClient } from "./packages/sdk/src/client";

const client = new FlagClient({
  baseUrl: "http://localhost:3000",
  environment: "staging",
  fallbackValue: false,
});

const enabled = await client.isEnabled("checkout-redesign", "user-123");
```

If the service is unreachable, the SDK returns the configured fallback value (or false by default).

## Usage Examples

Create a flag:

```bash
curl -X POST "http://localhost:3000/flags" \
  -H "content-type: application/json" \
  -H "x-actor-id: alice" \
  -d '{"key":"checkout-redesign","description":"New checkout flow"}'
```

```json
{
  "flag": {
    "key": "checkout-redesign",
    "description": "New checkout flow",
    "createdBy": "alice",
    "environments": {
      "staging": { "enabled": false, "targeting": [] },
      "production": { "enabled": false, "targeting": [] }
    }
  }
}
```

Enable a flag and set a rollout:

```bash
curl -X PATCH "http://localhost:3000/flags/checkout-redesign/state" \
  -H "content-type: application/json" \
  -H "x-actor-id: alice" \
  -d '{"environment":"staging","enabled":true}'

curl -X PATCH "http://localhost:3000/flags/checkout-redesign/rollout" \
  -H "content-type: application/json" \
  -H "x-actor-id: alice" \
  -d '{"environment":"staging","rollout":25}'
```

Evaluate a flag:

```bash
curl "http://localhost:3000/evaluate?flag=checkout-redesign&user=user-123&environment=staging"
```

```json
{
  "flag": "checkout-redesign",
  "enabled": true,
  "reason": "rollout",
  "environment": "staging"
}
```

Read history:

```bash
curl "http://localhost:3000/flags/checkout-redesign/history"
```

```json
{
  "entries": [
    {
      "flagKey": "checkout-redesign",
      "actor": "alice",
      "environment": "staging",
      "change": "state",
      "before": { "enabled": false, "targeting": [] },
      "after": { "enabled": true, "targeting": [] }
    }
  ]
}
```

## Requirement Injection

No extra day-2 injection text was provided with this repository. This section is reserved for that LMS-specific requirement when it is announced.

## Known Limitations

- There is no authentication layer.
- The service uses a file-backed JSON store rather than a production database.
- The admin UI is intentionally lightweight and focused on the core management workflow.
