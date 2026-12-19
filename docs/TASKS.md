# Implementation status

| Priority | Task | Status |
| --- | --- | --- |
| P0 | Monorepo, database schema, deployment and CI | Implemented. Compose production build and PostgreSQL migration check passed locally. |
| P0 | Authentication, grading and persistent progress | Implemented. Account isolation, repeat rewards and persistence tested. |
| P0 | Four modules, 12 missions and 20 questions | Implemented. The catalog includes safe cases, answer explanations and source links. |
| P0 | Landing page, dashboard, academy, simulators and profile | Implemented. Desktop and mobile reviewed. Six Playwright scenarios passed on the production stack. |
| P0 | Three original mascots and 24 lesson mini-games | Implemented with scenario boards, ordered grading and persistent XP. |
| P0 | README, API reference, content guide and defense script | Complete. |
| P1 | Public VPS deployment and external TLS certificate | Pending an actual VPS/hostname. |
| P2 | Public leaderboard, certificates, teacher mode and content editor | Optional backlog. |

Local checks include Ruff, nine pytest tests, ESLint, TypeScript, Vite, healthchecks, repeatable seeding and six Playwright scenarios with Chrome.
