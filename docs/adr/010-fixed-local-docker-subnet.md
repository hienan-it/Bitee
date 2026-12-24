# ADR 010: Fixed subnet for the local Docker network

## Status
Accepted

## Context
The owner's development machine has every Docker default range `172.17–31.0.0/16` taken by other projects. Docker's next default pool is `192.168.0.0/16` in `/20` blocks, which collides with the company network: LAN `192.168.10.0/24`, DNS `192.168.20.102`. A Docker bridge on `192.168.16.0/20` once made the DNS unreachable. P1-4 needs the production stack running locally (ROADMAP "Done when"), which creates the compose network `bitee_default`.

## Decision
- Pin the network of compose project `bitee` to **`10.250.10.0/24`**, which is outside `192.168.0.0/16`, outside the used `172.x` ranges and outside the VPN routes:
  - `docker-compose.yml` (dev, local only) declares it directly.
  - `infra/docker-compose.local.yml` is a local-only override for the production stack: `docker compose -f infra/docker-compose.prod.yml -f infra/docker-compose.local.yml …`.
- Dev and the production stack use **one subnet**. Both are project `bitee` and share the network name `bitee_default`; two subnets for one name would make compose refuse to switch between them.
- `infra/docker-compose.prod.yml` is **unchanged**, so the VPS keeps Docker's default and nothing about deploys changes.
- Not done: Docker's `default-address-pools` in `/etc/docker/daemon.json`. That would fix every project on the machine, but it is a system change that needs a Docker restart, so it is the owner's call (CLAUDE.md "Docker network & mạng công ty").

## Consequences
- After creating the network, `ip route get 192.168.20.102` still goes through `eno1` (checked when this was introduced).
- If `10.250.10.0/24` is ever routed by the company or the VPN, change it in both files together.
- Running the production stack locally prompted a fix: the JRE runtime image has no `jdk.random` module, so `RandomGenerator.getDefault()` failed at startup. Room seeds now come from `ThreadLocalRandom`. Tests run on a full JDK and could not catch this; only starting the image does.
