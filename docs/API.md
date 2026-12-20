# API contract

Base path: `/api`. All responses are JSON except the empty logout response. Errors return a localized `detail` string. Mutations require the configured Origin and the custom header `X-CSRF-Token: cyberlab`. The client sends JSON when there is a request body.

| Method and path | Access | Contract |
| --- | --- | --- |
| GET `/health` | Public | `{status: "ok"}` if the database answers |
| GET `/catalog` | Public | Modules with lesson blocks and quiz prompts, missions, lesson mini-games, achievements |
| POST `/auth/register` | Public | `{email, password, name}`, 201 with user and cookie |
| POST `/auth/login` | Public | `{email, password}`, user and cookie |
| POST `/auth/demo` | Public | New isolated demo user and cookie when `DEMO_ENABLED=true`; 404 otherwise |
| POST `/auth/logout` | Public | 204, revokes the active session and clears the cookie |
| GET `/me` | Account | `{id, name, email, demo}` |
| PATCH `/me` | Account | `{name}`, returns updated user |
| PATCH `/me/password` | Account | `{current_password, new_password}`, 200, revokes every other session |
| PATCH `/me/email` | Account | `{email, current_password}`, returns updated user, 409 when the address is taken |
| GET `/me/sessions` | Account | Active sessions: `{id, current, created, expires}` |
| DELETE `/me/sessions/{id}` | Account | 204, revokes the session; clearing the cookie when it is the current one |
| GET `/progress` | Account | XP, completed IDs, earned achievements, history, best scores and total accuracy counts |
| POST `/attempts` | Account | Records submission and returns `{created, result}` |

```json
{
  "request_id": "11a36b1c-db74-4eef-8bda-97e2e1cd3dbd",
  "item_id": "mail-inbox",
  "answers": {"mail-inbox": ["2"]}
}
```

For a quiz use `quiz-<module-id>` as the item ID and one list per question ID. Single-choice questions require one option and multi-choice questions accept multiple distinct options. A route game sends every step ID once in the chosen order. A password assembly sends only the chosen fragment IDs in the order they were added. An exercise that requires zero permissions accepts an empty list. Scores include per-question selection, solution and explanation. Account retries must send the original UUID and answers to replay the original result. XP and locks are derived server-side.

Registration requires a unique address, a name of 2–64 characters and a password of at least 12 characters that is not a common or trivially derived password. Changing a password or email re-verifies the current password; a wrong one answers 403.

Common statuses include 401 for a missing or invalid session, 403 for a locked mission or failed request policy, 404 for absent content, 409 for conflicting registrations or submission IDs, 422 for rejected input, and 429 for frequent authentication requests.
