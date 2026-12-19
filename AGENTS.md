# Repository instructions

- Keep application copy and educational content in Russian. Use English for code, identifiers and technical documentation.
- Keep the Vite SPA, FastAPI application and PostgreSQL database in the existing monorepo. Use the existing catalog and generic simulator components for new scenarios.
- Use fictional domains and inert assets in training. Keep training passwords in component state only.
- Grade account submissions and issue rewards in the backend. Preserve stable catalog IDs and the unique activity reward per user.
- Add an Alembic revision for schema changes. Check backend with Ruff and pytest and frontend with ESLint and the production build. Exercise the affected user flows with Playwright.
- Store secrets in the environment. Keep real credentials, local databases, browser traces and build output out of Git.
