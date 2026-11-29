# Shui

Shui is a REST API for a digital message board. Users can register, log in, write posts and comment on posts. Visitors without an account can post as guests. It is an individual examination project built on AWS Lambda, API Gateway and DynamoDB.

## Public API URL

https://gqp6ifi2k2.execute-api.eu-north-1.amazonaws.com

## Tech stack

Node.js 24 · AWS Lambda · API Gateway (HTTP API) · DynamoDB (three tables: `shui-users`, `shui-posts`, `shui-comments`) · Serverless Framework v4 · middy · Zod · bcryptjs · jsonwebtoken

## Install and deploy

You need Node.js 24, an AWS account with an IAM role for Lambda, and a Serverless Framework account.

```bash
npm install -g serverless
serverless login                   # run this outside the project folder
git clone https://github.com/eriknordvall/shui.git
cd shui
npm install
cp config.example.yml config.yml   # fill in your own org, role and jwtSecret
serverless deploy
serverless info                    # shows your API URL
```

Run `serverless login` before you go into the project folder. Inside it, login can't read the `org` from `config.yml` and fails.

`jwtSecret` signs every token. Use a long random string, for example from:

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

`config.yml` is in `.gitignore`. **Never commit it.**

If you get a `500`, run `serverless logs -f <function name>` to see the error.

## Endpoints

🔒 = requires `Authorization: Bearer <token>`. 🔓 = token optional.

| Method   | Path                       | What it does                                                    | Auth | Success |
| -------- | -------------------------- | --------------------------------------------------------------- | ---- | ------- |
| `GET`    | `/health`                  | Checks that the API is running                                  | –    | `200`   |
| `POST`   | `/auth/register`           | Registers a user                                                | –    | `201`   |
| `POST`   | `/auth/login`              | Logs in and returns a JWT (valid 1 hour)                        | –    | `200`   |
| `GET`    | `/posts`                   | Lists all posts, newest first. `?username=` filters on one user | –    | `200`   |
| `GET`    | `/posts/{postId}`          | Gets one post                                                   | –    | `200`   |
| `POST`   | `/posts`                   | Creates a post. Without a token it becomes a guest post         | 🔓   | `201`   |
| `PUT`    | `/posts/{postId}`          | Updates title and content of your own post                      | 🔒   | `200`   |
| `DELETE` | `/posts/{postId}`          | Deletes your own post and all its comments                      | 🔒   | `204`   |
| `GET`    | `/posts/{postId}/comments` | Lists the comments, oldest first                                | –    | `200`   |
| `POST`   | `/posts/{postId}/comments` | Comments on a post                                              | 🔒   | `201`   |

Validation rules:

| Field                 | Rule                                                                                                      |
| --------------------- | --------------------------------------------------------------------------------------------------------- |
| `username` (register) | 6–15 characters, trimmed                                                                                  |
| `password` (register) | 8–72 characters, at least one uppercase letter, one lowercase letter, one digit and one special character |
| `title`               | 1–100 characters, trimmed                                                                                 |
| `content` (post)      | 1–1000 characters, trimmed                                                                                |
| `content` (comment)   | 1–500 characters, trimmed                                                                                 |

The username always comes from the verified token, never from the body. Guest posts get a random name like `phoenix047` and `isGuest: true`. They can never be updated or deleted.

## Data model

| Table           | Key             | Index                                                                                |
| --------------- | --------------- | ------------------------------------------------------------------------------------ |
| `shui-users`    | `username`      | –                                                                                    |
| `shui-posts`    | `id`            | `postsByDate` (`entity` + `createdAt`), `postsByUsername` (`username` + `createdAt`) |
| `shui-comments` | `postId` + `id` | –                                                                                    |

Every post is saved with `entity: "POST"`, so `postsByDate` can list all posts sorted by date with a `Query` instead of a `Scan`. The field is removed before the post is returned.

Comment ids are random UUIDs, so the sort key doesn't give the right order. The service sorts comments by `createdAt`.

## Project structure

```text
functions/      One folder per endpoint, each with an index.mjs handler
middlewares/    auth, validate (Zod) and errorHandler
services/       Business logic: ownership, guest posts, 401/403/404/409
repositories/   The only files that talk to DynamoDB
schemas/        Zod schemas for bodies and query parameters
utils/          DynamoDB client, responses and guest names
```

A request goes handler → service → repository. Handlers never talk to DynamoDB directly.

## How to build an endpoint

- Write a named handler, then wrap it in middy on the last line. Middleware order: `auth()` → `httpJsonBodyParser()` → `validateBody(schema)` → `errorHandler()`. That way a missing token gives `401` before an invalid body gives `400`.
- Errors: `throw createError(status, message)`. Success: `return sendResponse(status, data)`.
- Checks run in the order `401` → `400` → `404` → `403`.
- Business rules belong in `services/`, DynamoDB calls in `repositories/`.

| Don't                               | Do                                                            |
| ----------------------------------- | ------------------------------------------------------------- |
| Read `username` from the body       | `event.user.username` from `auth()`                           |
| Validate by hand in the handler     | A Zod schema + `validateBody(schema)`                         |
| Delete returns `200` with a message | `sendResponse(204)` — no body                                 |
| `ScanCommand` for lists             | `QueryCommand` on an index                                    |
| Return the DynamoDB item as it is   | `toPost` / `toComment` — no internal fields, no password hash |

## Code style

Prettier formats the code: spaces, quotes, semicolons and line breaks. The settings are in `.prettierrc`. `npm install` installs it.

```bash
npm run format         # formats every .mjs file
npm run format:check   # only checks, changes nothing
```

Run `npm run format` before you commit.

Prettier can't fix everything. Follow these rules too:

| Rule                                                                  | Example                                                                                         |
| --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Every file starts with a doc comment: the route, then what it does    | `/** POST /posts/{postId}/comments` · `Creates a comment on a post. */`                         |
| Named handler, then middy on the last line                            | `const createCommentHandler = async (event) => { … };`                                          |
| New ids come from Node                                                | `import { randomUUID } from "node:crypto";`                                                     |
| Import order: `node:` → npm packages → own files, `errorHandler` last | `node:crypto` → `@middy/core` → `../../../services/…` → `../../../middlewares/errorHandler.mjs` |
| A doc comment directly above every handler and function               | one-line description, `@param`, `@returns`, `@throws`                                           |
| Build objects in the same field order as the API responses            | post: `id, username, isGuest, title, content, createdAt, updatedAt`                             |

Comments explain **why**, not what the code already says.

## Shared functions

| File                        | Functions                                                                                    |
| --------------------------- | -------------------------------------------------------------------------------------------- |
| `repositories/users.mjs`    | `getUser`, `createUser`                                                                      |
| `repositories/posts.mjs`    | `getAllPosts`, `getPostsByUsername`, `getPostById`, `createPost`, `updatePost`, `deletePost` |
| `repositories/comments.mjs` | `getCommentsByPost`, `createComment`, `deleteCommentsByPost`                                 |
| `services/auth.mjs`         | `registerUser`, `loginUser`                                                                  |
| `services/posts.mjs`        | `listPosts`, `getPost`, `addPost`, `editPost`, `removePost`                                  |
| `services/comments.mjs`     | `listComments`, `addComment`                                                                 |
| `utils/`                    | `sendResponse`, `generateGuestName`, `db`, `TABLES`                                          |

Get-functions return `undefined` when nothing is found. List-functions return `[]` when the list is empty.

## Error messages

All errors look like `{ "error": "..." }`.

| Case                                       | Status | Message                                                        |
| ------------------------------------------ | ------ | -------------------------------------------------------------- |
| Body is not a JSON object                  | 400    | `Request body must be a valid JSON object`                     |
| A field breaks a validation rule           | 400    | The Zod message, for example `Your post title cannot be empty` |
| No token on a protected route              | 401    | `Missing token`                                                |
| Wrong format, invalid or expired token     | 401    | `Invalid or expired token`                                     |
| Wrong username or password                 | 401    | `Invalid username or password`                                 |
| Change someone else's post or a guest post | 403    | `You can only change your own posts`                           |
| Unknown post                               | 404    | `Post not found`                                               |
| Username already exists                    | 409    | `Username is already taken`                                    |
| Anything unexpected                        | 500    | `Internal server error`                                        |

## Git workflow

- Branch from the latest `dev`: `type/SHUI-NNN-short-description`, for example `feature/SHUI-012-comments`.
- Commit as `type [SHUI-NNN] Description`, for example `feat [SHUI-012] Add create comment endpoint`. Types: `feat`, `fix`, `refactor`, `chore`, `docs`.
- Name the files you add. Never `git add .`
- Open a pull request into `dev`, not `main`, with `Closes #NNN` in the description. `main` only gets merges from `dev`.

## Testing

The Insomnia collection is in `insomnia/shui-collection.yaml`. It tests every endpoint in the same order as the endpoint table above, including the errors (`400`, `401`, `403`, `404`, `409`).

1. In Insomnia, go to the home screen and click **Import**. Choose `insomnia/shui-collection.yaml`. Import it as a **new** collection.
2. `base_url` in the Base Environment already points to the public API URL. To test your own deploy, change it to the URL from `serverless info`.
3. Right-click the collection → **Run**, and run all folders in order.

The login request saves the token and the POST requests save the new ids, so you never copy them by hand.

Users and guest posts can't be deleted through the API, so every run leaves two `tester` users and one guest post in the database.

The last folder, **7 Clean up**, deletes the post the run created and checks that its comments are gone too.

## Glossary

| Word              | Meaning                                                                                                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Handler           | The function Lambda runs for each request.                                                                                                                                |
| Middleware        | Code that runs before or after the handler, like auth, validation or error handling.                                                                                      |
| JWT               | A signed token that proves who you are. Sent as `Authorization: Bearer <token>`.                                                                                          |
| GSI               | Global secondary index. Lets you `Query` a table on other keys than the primary key.                                                                                      |
| `Query` vs `Scan` | `Query` reads one partition key. `Scan` reads the whole table and is slower.                                                                                              |
| Status codes      | `200` OK · `201` Created · `204` Deleted, no body · `400` Invalid input · `401` Not logged in · `403` Not allowed · `404` Not found · `409` Conflict · `500` Server error |

## Author

- [Erik Nordvall](https://github.com/eriknordvall)
