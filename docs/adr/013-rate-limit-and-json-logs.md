# ADR 013: Per-IP rate limit and JSON logs

## Status
Accepted

## Context
P2-3 asks for a per-IP limit on room creation and swipes, and JSON logs in production (SPEC §7). There is one backend instance and no Redis (CLAUDE.md). Bucket4j is not in the stack list, and the owner agreed to a small in-memory limiter instead. The backend sits behind Nginx, so the TCP peer it sees is the Nginx container, not the phone.

## Decision
- **Token bucket per IP, in memory** (`config/RateLimiter`): a client can make `perMinute` requests at once, then one more each `60 / perMinute` seconds. Buckets that have refilled completely are dropped every 1024 calls, so memory stays bounded by recent clients.
- **Limits** (`bitee.rate-limit.*`, generous because an office NAT puts many people behind one IP):
  - `POST /api/v1/rooms`: 20 per minute.
  - `POST /api/v1/rooms/{code}/swipes`: 120 per minute. A deck has at most 40 cards; a repeated swipe still counts.
  - Reads are not limited.
- **Over the limit**: a servlet filter answers 429 `{ "code": "RATE_LIMITED", ... }` with `Retry-After` in seconds, before any controller or database work. It is a filter, so the body is written there rather than by `GlobalExceptionHandler`. The frontend shows "Bạn thao tác nhanh quá…" and treats 429 as retryable.
- **Client IP**: `server.forward-headers-strategy=native` makes Tomcat take `X-Forwarded-For` when the request comes from a private address, i.e. the Nginx container. Nginx **sets** that header to `$remote_addr` instead of appending to it, so a client cannot choose its own address.
- **JSON logs**: profile `prod` (set in `infra/docker-compose.prod.yml`) turns on Spring Boot structured logging in ECS format and turns off the banner. JVM flags moved from `JAVA_TOOL_OPTIONS` to the `java` command line, because that variable makes the JVM print a plain-text line first. CI checks that every backend log line in the production stack is JSON.

## Consequences
- The limit is per backend process: it resets on restart and would not be shared by a second instance. If the app ever scales out, move to a shared store (e.g. Redis) or limit in Nginx.
- Integration tests share one context with very high limits (`AbstractIntegrationTest`). `RateLimitApiTest` runs in its own context with small limits, which costs one more Postgres container per run.
- Checked against the local production stack: 20 room creations from one client pass and the next ones get 429; a forged `X-Forwarded-For` is ignored; `docker compose logs backend` is JSON only.
