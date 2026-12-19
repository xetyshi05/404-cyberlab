# API contract

Base path: `/api`. All responses are JSON except the empty logout response. Errors return a localized `detail` string. Mutations require the configured Origin and the custom header `X-CSRF-Token: cyberlab`. The client sends JSON when there is a request body.

| Method and path | Access | Contract |
| --- | --- | --- |
| GET `/health` | Public | `{status: "ok"}` if the database answers |
| GET `/catalog` | Public | Modules with lesson blocks and quiz prompts, missions, lesson mini-games, achievements |
| POST `/auth/register` | Public | `{email, password, name}`, 201 with user and cookie |
| POST `/auth/login` | Public | `{email, password}`, user and cookie |
| POST `/auth/demo` | Public | New isolated demo user and cookie when enabled |
| POST `/auth/logout` | Public | 204, revokes the active session and clears the cookie |
| GET `/me` | Account | `{id, name, email, demo}` |
| PATCH `/me` | Account | `{name}`, returns updated user |
| GET `/progress` | Account | XP, completed IDs, earned achievements, history, best scores and total accuracy counts |
| POST `/attempts` | Account | Records submission and returns `{created, result}` |
| POST `/guest/grade` | Public | Returns a grade with feedback and proposed reward, without persistence |

```json
{
  "request_id": "11a36b1c-db74-4eef-8bda-97e2e1cd3dbd",
  "item_id": "mail-inbox",
  "answers": {"mail-inbox": ["2"]}
}
```

For a quiz use `quiz-<module-id>` as the item ID and one list per question ID. Single-choice questions require one option and multi-choice questions accept multiple distinct options. An ordered mini-game sends each option ID once in the chosen order. An exercise that requires zero permissions accepts an empty list. Scores include per-question selection, solution and explanation. Account retries must send the original UUID and answers to replay the original result. XP and locks are derived server-side.

Common statuses include 401 for a missing or invalid session, 403 for a locked mission or failed request policy, 404 for absent content, 409 for conflicting registrations or submission IDs, 422 for rejected input, and 429 for frequent authentication requests.
