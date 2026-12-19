# Architecture

Caddy serves the compiled React application and proxies the same-origin `/api` path to one FastAPI process. API and PostgreSQL use private Compose networks. Only Caddy publishes ports. The API image applies migrations and synchronizes the structured catalog before starting Uvicorn.

| Layer | Responsibility |
| --- | --- |
| `frontend/src/features` | Landing, authentication, workspace, academy, simulators and results |
| `frontend/src/api.ts` | HTTP and TanStack Query state |
| `frontend/src/model.ts` | Catalog contracts, guest progression, level thresholds |
| `backend/app/content.json`, `backend/app/games.json` | Versioned lessons, questions, missions, mini-games and achievement definitions |
| `backend/app/catalog.py` | Public projection that strips answer keys, idempotent database seed |
| `backend/app/learning.py` | Validation, scoring, unlocks, transactional XP and achievements |
| `backend/app/auth.py` | Credentials, signed cookies, session records and rate limiting |

The seed mirrors the catalog into modules, lessons, missions, questions and achievements. Grading and the public catalog read the same versioned source from the API image. This keeps content changes reviewable and graders consistent across replicas of the same version.

In account mode a client-generated UUID identifies a submission. A row update serializes an account's writes. The transaction inserts the attempt and, on the first successful result for that activity, its unique completion row and XP. Rewards are persisted alongside the attempt. In guest mode the API grades without saving an attempt, and the SPA applies the same reward rules to browser storage. Guest progress and account progress are independent.

Each quiz passes at four of five correct and awards 60 XP. A mission or mini-game awards its catalog value on first success. Ordered minigame submissions must contain each available card exactly once and match the solution in sequence. Accuracy includes every attempt. For a skill, each activity contributes its best normalized result and unattempted activities contribute zero. Overall completion counts unique successful missions and quizzes against the catalog. Recommendations begin with the lowest-scoring topic and select an available unfinished activity, starting with the lesson minigames. The profile shows the latest 30 attempts while progress aggregates all recorded attempts.
