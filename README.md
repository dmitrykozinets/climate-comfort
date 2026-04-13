# Climate Comfort

A full-stack travel recommendation app that calculates **comfort scores (0–100)** for any city on Earth, powered by 30 years of weather station data from Meteostat.

## Features

- **Comfort Scoring** — multi-factor algorithm considering temperature, rainfall, humidity, wind, and sunshine
- **Prime Months** — months scoring ≥ 75 are flagged as ideal travel windows
- **Seasonal Aggregation** — best season determined automatically
- **City Comparison** — compare up to 4 cities side-by-side with line, area, and radar charts
- **°C / °F Toggle** — switch temperature units globally
- **Local Caching** — H2 database stores climate normals to reduce external API calls
- **Swagger UI** — interactive API docs at `/docs`
- **Docker-ready** — single `docker compose up` for production deployment

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Backend** | Scala 3, ZIO 2, http4s, Tapir, Doobie, H2, sbt |
| **Frontend** | React 19, TypeScript, Vite, Mantine 7, Recharts, TanStack Query |
| **Infra** | Docker Compose, Nginx (reverse proxy + SPA) |

## Architecture

```
frontend/           React SPA (Vite dev / Nginx prod)
  └─ /api/* ──────► backend/          Scala REST API (port 8080)
                      ├─ api/          Tapir endpoints + http4s routes
                      ├─ domain/       Scoring engine + comfort service
                      └─ infra/        H2 DB, Meteostat client, Nominatim geocoding
```

## API Endpoints

| Method | Path | Params | Description |
|--------|------|--------|-------------|
| GET | `/api/v1/cities` | — | List all cached cities |
| GET | `/api/v1/recommendation` | `?city=Bangkok` | Comfort scores for each month + best month/season |
| GET | `/api/v1/climate` | `?city=Bangkok` | Raw 30-year climate normals (temp, rain, humidity, wind, sunshine) |
| GET | `/health` | — | Service health status including database connectivity |

Swagger UI is available at [http://localhost:8080/docs](http://localhost:8080/docs).

## Getting Started

### Prerequisites

- **Java 17+** and **sbt** (backend)
- **Node.js 20+** and **pnpm** (frontend)
- **RapidAPI key** for Meteostat (optional — seed data included for 10 cities)

### Development

**Backend:**

```bash
cd backend
sbt run
# API on http://localhost:8080
# H2 console on http://localhost:8082
```

**Frontend:**

```bash
cd frontend
pnpm install
pnpm dev
# App on http://localhost:5173 (proxies /api to :8080)
```

### Docker (production)

```bash
docker compose up --build
# Frontend on http://localhost:3000
# Backend on http://localhost:8080
```

Set the `RAPIDAPI_KEY` environment variable for Meteostat lookups of new cities:

```bash
RAPIDAPI_KEY=your_key docker compose up --build
```

## Scoring Algorithm

The comfort score (0–100) is calculated per month starting from a base of 100, then applying penalties and bonuses:

| Factor | Formula | Details |
|--------|---------|---------|
| **Temperature** | `|avgTemp − 22| × 1.5` | Penalty for deviation from ideal 22 °C |
| **Heat spike** | `max(0, avgHigh − 28) × 2.0` | Extra penalty when avg high exceeds 28 °C |
| **Rainfall** | `min(25, precipitation × 0.1)` | Penalty scaled by monthly precipitation, capped at 25 pts |
| **Humidity** | `max(0, (humidity − 50) × 0.4)` | Only applied when avg temp > 20 °C |
| **Wind** | `max(0, (wind − 15) × 1.2)` | Penalty kicks in above 15 km/h |
| **Sunshine** | `min(10, minutes / 2000)` | Bonus for sunshine, capped at 10 pts |

A month with score **≥ 75** is marked as a **prime** travel month.

## Project Structure

```
backend/
  src/main/scala/climate/
    App.scala                    ZIO entry point
    api/
      Endpoints.scala            Tapir endpoint definitions
      Routes.scala               http4s route binding
      ApiModels.scala            Response DTOs + JSON codecs
    domain/
      Models.scala               Core domain types
      ScoringEngine.scala        Comfort score calculation
      ComfortService.scala       Business logic orchestration
    infra/
      DbInit.scala               H2 schema + seed data
      MeteostatClient.scala      Meteostat + Nominatim integration
      CityRepository.scala       Database access (Doobie)
  src/main/resources/
    climate_data.json            Seed data for 10 cities

frontend/
  src/
    App.tsx                      React Router setup
    api/
      client.ts                  Fetch wrappers
      hooks.ts                   TanStack Query hooks
      types.ts                   Shared TypeScript interfaces
    components/
      Layout.tsx                 App shell + nav
      CityCard.tsx               City summary card
      ScoreChart.tsx             Comfort score area chart
      ClimateCharts.tsx          Temperature + rainfall charts
    pages/
      Home.tsx                   City grid + search
      CityDetail.tsx             Detailed city analysis (3 tabs)
      Compare.tsx                Multi-city comparison
    utils/
      formatTemperature.ts       Unit conversion helpers
      scoreColor.ts              Score → color mapping
      TemperatureUnitContext.tsx  Global °C/°F state
```

## Database

H2 in-memory database with two tables:

- **cities** — `id`, `name`, `station`
- **monthly_data** — `city_id`, `month`, `tavg`, `tmax`, `prcp`, `rhum`, `wspd`, `tsun`

Pre-seeded from `climate_data.json` on startup. Data persists via Docker volume (`backend-data`).

## License

Private project.
