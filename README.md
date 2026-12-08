# Shortly

A scalable URL shortener built with Java 21 and Spring Boot 4, designed around the parts that actually matter at scale: fast redirects, distributed rate limiting, and analytics that never block the hot path.

Short links are the easy part. Keeping a redirect fast when traffic grows is the interesting problem, and every design decision in this project is documented and measured.

## Contents

- [What it does](#what-it-does)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [API reference](#api-reference)
- [Running locally](#running-locally)
- [Running with Docker Compose](#running-with-docker-compose)
- [Frontend](#frontend)
- [Testing](#testing)
- [Load testing](#load-testing)
- [Design decisions](#design-decisions)
- [Known limitations](#known-limitations)
- [Roadmap](#roadmap)
- [Project layout](#project-layout)

## What it does

| Capability | Detail |
| --- | --- |
| Short code generation | Base62 encoding of the database identity, so codes are short and collision-free by construction |
| Custom aliases | 3 to 20 characters, `[a-zA-Z0-9_-]`, with reserved words blocked |
| Link expiry | Optional, 1 to 3650 days. Expired links return 404 and are evicted from cache |
| Redis caching | Cache-aside on the redirect path, with a TTL that never outlives the link itself |
| API keys | 43-character keys generated with `SecureRandom`, sent as the `X-API-Key` header |
| Rate limiting | Token bucket in Redis, enforced by an atomic Lua script so it works across every instance |
| Click analytics | Clicks published to Kafka, aggregated by a background consumer into PostgreSQL |
| Horizontal scaling | Two stateless app instances behind Nginx, sharing Redis and PostgreSQL |
| Web dashboard | React frontend for creating links, managing the API key and viewing analytics |

## Architecture

```
                          Client
                            │
                            ▼
                     Nginx (round robin)
                            │
              ┌─────────────┴─────────────┐
              ▼                           ▼
     Spring Boot app1              Spring Boot app2
              │                           │
   ┌──────────┼──────────┬────────────────┤
   ▼          ▼          ▼                ▼
 Redis    PostgreSQL   Kafka          (stateless)
(cache +  (source of  (click
 buckets)   truth)    events)
                         │
                         ▼
                analytics consumer
                         │
                         ▼
                  click_stats table
```

### Redirect path

```
GET /{code}
  → Redis GET shorturl:{code}
      hit  → 302 (PostgreSQL never touched)
      miss → PostgreSQL SELECT
             → expired?  evict cache, 404
             → valid?    cache with min(24h, time until expiry), 302
  → publish ClickEvent to Kafka (fire and forget)
```

The Kafka publish happens after the lookup succeeds and never blocks the response. If Kafka is down, the redirect still returns 302 and the failure is logged.

### Write path

```
POST /api/v1/urls
  → validate X-API-Key against api_keys
  → token bucket check in Redis (Lua, atomic)
  → validate URL scheme and host
  → alias path:     check availability, insert, catch unique violation
  → generated path: insert, then Base62-encode the returned id
  → 201 Created
```

## Tech stack

| Layer | Technology |
| --- | --- |
| Language | Java 21 |
| Framework | Spring Boot 4.0.10 |
| Database | PostgreSQL 16 |
| Cache and rate limiting | Redis 7 |
| Messaging | Apache Kafka 3.9 (KRaft mode, no ZooKeeper) |
| Load balancer | Nginx |
| Build | Maven Wrapper |
| Testing | JUnit 5, MockMvc, Testcontainers |
| Load testing | k6 |
| Containers | Docker and Docker Compose |
| Frontend | React 19, Vite, Tailwind CSS v4, React Router, Lucide icons |

## API reference

Base URL when running locally: `http://localhost:8080`

### Create an API key

```
POST /api/v1/keys?owner=shameel
```

Returns `201` with the raw key as plain text. Store it; it is required for every write.

### Create a short URL

```
POST /api/v1/urls
Content-Type: application/json
X-API-Key: <your key>

{
  "longUrl": "https://github.com",
  "customAlias": "my-repo",
  "expiresInDays": 30
}
```

`customAlias` and `expiresInDays` are optional. Response:

```json
{
  "shortCode": "my-repo",
  "shortUrl": "http://localhost:8080/my-repo",
  "longUrl": "https://github.com",
  "createdAt": "2026-12-08T04:12:09.182Z",
  "expiresAt": "2027-01-07T04:12:09.182Z"
}
```

`expiresAt` is omitted entirely when the link never expires.

### Redirect

```
GET /{shortCode}
```

Returns `302 Found` with a `Location` header. No API key required, because anyone holding the link should be able to follow it.

`302` is used rather than `301` deliberately: a `301` is cached by browsers permanently, which would make click analytics useless and make the link impossible to retire.

### Analytics

```
GET /api/v1/analytics/{shortCode}
X-API-Key: <your key>
```

```json
{
  "shortCode": "my-repo",
  "longUrl": "https://github.com",
  "totalClicks": 42,
  "lastClicked": "2026-12-08T04:30:11.004Z",
  "createdAt": "2026-12-08T04:12:09.182Z"
}
```

### Error format

Every error returns the same shape:

```json
{
  "timestamp": "2026-12-08T04:33:08.148Z",
  "status": 409,
  "error": "Conflict",
  "message": "Alias already in use: my-repo",
  "path": "/api/v1/urls"
}
```

| Status | When |
| --- | --- |
| 400 | Invalid or empty URL, bad alias characters, reserved alias, malformed JSON |
| 401 | Missing or invalid API key |
| 404 | Short code not found, or the link has expired |
| 409 | Custom alias already taken |
| 429 | Rate limit exceeded |

## Running locally

### Prerequisites

- Java 21
- PostgreSQL 16 running on `localhost:5432`
- Redis running on `localhost:6379`
- Kafka running on `localhost:9092` (optional; redirects work without it)

### Database setup

```bash
createdb -U postgres shortly
```

Hibernate creates the tables on first start.

### Start the application

```bash
./mvnw spring-boot:run
```

The app listens on `http://localhost:8080`.

### Configuration

Every setting reads an environment variable with a local default, so the same build runs locally and in Docker:

| Variable | Default |
| --- | --- |
| `DB_URL` | `jdbc:postgresql://localhost:5432/shortly` |
| `DB_USERNAME` | `postgres` |
| `DB_PASSWORD` | `admin123` |
| `REDIS_HOST` | `localhost` |
| `REDIS_PORT` | `6379` |
| `KAFKA_BOOTSTRAP_SERVERS` | `localhost:9092` |
| `SERVER_PORT` | `8080` |
| `APP_BASE_URL` | `http://localhost:8080` |

The `DB_PASSWORD` default is for local development only. Set a real value through the environment in any shared or deployed setup.

Rate limit tuning lives in `application.properties`:

```properties
app.ratelimit.capacity=10
app.ratelimit.refill-per-minute=10
app.cache.ttl-hours=24
```

## Running with Docker Compose

This starts the full system: PostgreSQL, Redis, Kafka, two app instances and Nginx.

```bash
docker build -t shortly-app .
docker compose up -d
```

Check everything is healthy:

```bash
docker compose ps
```

Smoke test through Nginx:

```bash
KEY=$(curl -sS -X POST "http://localhost:8080/api/v1/keys?owner=demo")

curl -s -X POST http://localhost:8080/api/v1/urls \
  -H "Content-Type: application/json" \
  -H "X-API-Key: $KEY" \
  -d '{"longUrl":"https://github.com","customAlias":"demo"}'

curl -i http://localhost:8080/demo
```

### Port map

| Service | Container port | Host port |
| --- | --- | --- |
| Nginx | 80 | 8080 |
| PostgreSQL | 5432 | 5433 |
| Redis | 6379 | 6380 |
| Kafka | 9092 | 9093 |

The infrastructure ports are deliberately shifted so Docker does not collide with services installed directly on the host.

### Useful commands

```bash
docker compose logs -f app1 app2   # follow both instances
docker compose down                # stop everything
docker compose down -v             # stop and wipe the database volume
```

> **Warning:** do not use `fuser -k 8080/tcp` while Compose is running. It kills Docker's port-forwarding process and leaves containers running but unreachable.

## Frontend

A React dashboard lives in `frontend/`. It uses a cardboard and shipping-label design; see [`frontend/README.md`](frontend/README.md) for the design system and which analytics are real versus sample data.

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

Vite proxies `/backend/*` to `http://localhost:8080`, so the browser only ever talks to one origin and CORS never applies in development.

| Page | Purpose |
| --- | --- |
| `/` | Landing page explaining the architecture |
| `/app` | Create links, view recent links, copy and jump to stats |
| `/app/analytics` | Look up click counts for any short code |
| `/app/settings` | Generate, reveal, copy and remove the API key |

The API key is kept in browser local storage so it survives a refresh.

A GitHub Actions workflow (`.github/workflows/frontend.yml`) installs dependencies, lints and builds the frontend on every change under `frontend/`.

## Testing

```bash
./mvnw test
```

### Unit tests

`Base62EncoderTest` covers encoding behaviour including boundary values.

### Integration tests

`ShortUrlIntegrationTest` runs the full HTTP stack against a real PostgreSQL and Redis started by Testcontainers:

- create a short URL
- redirect returns 302 with the correct `Location`
- unknown code returns 404
- invalid and empty URLs return 400
- custom alias is honoured
- duplicate alias returns 409
- reserved alias returns 400
- expired link returns 404
- missing API key returns 401
- exceeding the bucket returns 429

Testcontainers is used instead of H2 on purpose. H2 does not behave like PostgreSQL, and `ON CONFLICT` upserts would not even parse there, so tests that pass on H2 can still fail in production.

Kafka is not started for tests. The listener is disabled through test properties and the publisher is fire-and-forget, so redirect tests pass without a broker.

## Load testing

The k6 script in `load-tests/redirect-test.js` ramps to 200 virtual users against the redirect endpoint for 90 seconds.

```bash
docker run --rm \
  --add-host host.docker.internal:host-gateway \
  -v "$PWD/load-tests:/scripts:ro" \
  grafana/k6 run /scripts/redirect-test.js \
  | tee docs/load-test-results.txt
```

Thresholds: under 1 percent failures, p95 under 500 ms.

### Results

| Metric | Value |
| --- | --- |
| Throughput | 686 requests per second |
| Average latency | 127.5 ms |
| Median latency | 61.1 ms |
| p90 latency | 336.1 ms |
| p95 latency | 491.1 ms |
| Failed requests | 0.00% (0 of 61,733) |

Both thresholds passed. The full k6 output is in [`docs/load-test-results.txt`](docs/load-test-results.txt).

These were measured on a single laptop acting as both the load generator and the server, so they describe this setup rather than any absolute production ceiling.

## Design decisions

### Base62 over random strings or hashing

Encoding the database identity guarantees uniqueness with no collision-retry loop and no extra lookup. Random strings need a uniqueness check on every insert; hashing the URL makes codes long and leaks the destination.

The trade-off is that codes are sequential and therefore enumerable. A production system would encrypt the identity or add a per-row salt before encoding.

### Cache-aside over write-through

Most links are never clicked. Caching on write would fill Redis with entries nobody reads. Cache-aside means only links that are actually requested occupy memory.

Invalidation is handled mostly by TTL, and the cache TTL is capped at the link's own remaining lifetime, so an expired link can never be served from cache.

The known weakness is a cache stampede: if a hot key expires while a thousand requests arrive, all of them miss and hit PostgreSQL together. The fix is request coalescing or a short per-key lock.

### Token bucket in a Lua script

A fixed-window counter allows a double burst at the window boundary: ten requests at 00:59 and ten more at 01:00. A token bucket smooths this by refilling continuously.

The read-modify-write on the bucket has to be atomic, otherwise two instances can both read the same token count and both allow a request. Redis runs the Lua script as a single operation, which removes the race entirely.

The timestamp is passed in from Java rather than read inside the script. That keeps the script deterministic for replication and makes it testable with a fixed clock.

### Analytics through Kafka

Writing a click to PostgreSQL inside the redirect would add database latency to the hottest path and lock the same row repeatedly for popular links. Publishing to Kafka decouples it.

If the consumer dies, messages stay in the topic and it resumes from its committed offset. If Kafka itself dies, redirects keep working and only analytics pauses, which is the correct priority ordering.

The short code is used as the message key so all clicks for one link land on the same partition and are processed in order.

### Upsert instead of read-modify-write for counters

Click counts use a single statement:

```sql
INSERT ... ON CONFLICT (short_code) DO UPDATE SET total_clicks = total_clicks + 1
```

Reading the row, adding one and saving would lose updates under concurrency. One atomic statement cannot.

### Stateless instances

No session state, no in-memory counters, no local cache. Everything shared lives in Redis or PostgreSQL. That is what makes a third instance a configuration change rather than a code change.

## Known limitations

These are real and deliberate, not oversights.

1. **Schema is managed by `ddl-auto=update`.** This silently fails when adding a `NOT NULL` column to a table that already has rows, which happened during development and had to be fixed with a manual `ALTER TABLE`. Flyway migrations are the correct answer.
2. **The frontend link list is browser-local.** There is no `GET /api/v1/urls` endpoint yet, so the dashboard stores created links in local storage. Clearing browser data loses the list, though the links themselves still work.
3. **No click time series.** The analytics endpoint returns a total and a last-clicked timestamp. The charts on the analytics page are labelled "Sample split" and are illustrative; a `clicks_by_day` aggregate and click-level endpoints would be needed to make them real.
4. **API keys are stored in plaintext.** They should be stored as a hash, the same way passwords are, with only a short prefix kept for display.
5. **Redirects are not rate limited.** Only write and analytics endpoints are. A real deployment would also need limits on the redirect path, probably by IP at the Nginx layer.
6. **Nginx passes the client IP through but the app trusts it blindly.** `X-Forwarded-For` can be spoofed if the app is ever exposed without a trusted proxy in front.

## Roadmap

| Priority | Item |
| --- | --- |
| High | Replace `ddl-auto` with Flyway migrations |
| High | Hash API keys at rest |
| High | `GET /api/v1/urls` so the dashboard reads from the server |
| Medium | Daily click aggregation and a time-series endpoint |
| Medium | Spring Boot Actuator plus Prometheus metrics, including cache hit ratio and failed Kafka publishes |
| Medium | Request coalescing to prevent cache stampedes |
| Low | Soft delete and link editing |
| Low | QR code generation per link |

## Project layout

```
shortly/
├── src/main/java/com/shameel/shortly/
│   ├── config/          Redis template, CORS
│   ├── controller/      REST endpoints
│   ├── dto/             Request and response records
│   ├── entity/          JPA entities
│   ├── event/           ClickEvent record
│   ├── exception/       Custom exceptions and the global handler
│   ├── repository/      Spring Data repositories
│   ├── service/         Business logic, cache, rate limiter, Kafka producer and consumer
│   └── util/            Base62 encoder
├── src/main/resources/
│   ├── scripts/         token_bucket.lua
│   └── application.properties
├── src/test/java/       Unit and Testcontainers integration tests
├── frontend/            React dashboard
├── load-tests/          k6 scripts
├── docs/                Load test results
├── nginx/               Load balancer configuration
├── .github/workflows/   Frontend CI
├── Dockerfile
└── docker-compose.yml
```

## Next steps

1. Add a screenshot of the dashboard near the top of this file.
2. Deploy the Compose stack to a single VM or split the services across Railway, Render or Fly.io, then update the base URL in this README.