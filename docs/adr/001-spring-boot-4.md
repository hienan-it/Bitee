# ADR 001: Use Spring Boot 4.x instead of 3.x

## Status
Accepted

## Context
`CLAUDE.md` originally locked the backend stack to Spring Boot 3.x. As of this writing, start.spring.io (Spring Initializr) only generates projects for Spring Boot >=4.0 — the hosted service no longer serves 3.x. Spring Boot 4.x requires Java 17+ (Java 21 is already the chosen JDK) and keeps the same dependency ids used in SPEC.md (web, data-jpa, websocket, flyway, actuator, validation, postgresql, testcontainers).

## Decision
Scaffold the backend on Spring Boot 4.2.0 instead of 3.x. `CLAUDE.md` is updated to say "Spring Boot 4.x".

## Consequences
- No change to the data model, API contract, or Match logic in SPEC.md.
- Some Spring Framework 7 / Boot 4 API changes may surface while implementing later tasks (e.g. renamed starters such as `spring-boot-starter-webmvc`); address them as they come up rather than up front.
