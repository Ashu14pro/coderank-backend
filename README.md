# CodeRank Backend

CodeRank is an online code runner backend with a browser-based coding workspace. It supports Python, JavaScript, and C++ and uses a config-driven language layer so additional languages can be added without changing the core execution API.

## Features

- User registration and login with JWT authentication
- Code execution for Python, JavaScript, and C++
- Input handling through `stdin`
- MongoDB storage for users and execution history
- Rate limiting and request validation middleware
- Docker execution support with CPU, memory, network, and timeout limits
- Local execution mode for development on Windows
- Config-driven language registry for future language support

## Diagrams

- [High Level Design](docs/hld-diagram.svg)
- [Code Execution Flow](docs/code-execution-flow.svg)
- [Database Schema](docs/db-schema.svg)

## Tech Stack

- Node.js
- Express.js
- MongoDB with Mongoose
- JWT for authentication
- Docker for isolated execution mode
- HTML, CSS, and JavaScript for the browser UI

## Run Locally

```bash
npm install
copy .env.example .env
npm run dev
```

Open:

```text
http://localhost:5000
```

For MongoDB through Docker:

```bash
docker compose up -d
```

For Docker-based language images:

```bash
npm run docker:images
```

## Deploy To Vercel

CodeRank uses Vercel Sandbox for production code execution. Vercel automatically authenticates Sandbox through the deployed project's OIDC identity.

```bash
npx vercel
npx vercel --prod
```

Recommended Vercel environment variables:

```env
EXECUTION_MODE=vercel
VERCEL_SANDBOX_REGION=bom1
EXECUTION_TIMEOUT_MS=15000
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
```

Set `MONGO_URI` to a MongoDB Atlas connection string to enable registration, login, saved executions, and history. The public code runner works without MongoDB; completed guest runs are returned without persistence.

## Environment Variables

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/coderank
JWT_SECRET=your_super_secret_key
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5000
EXECUTION_MODE=local
VERCEL_SANDBOX_REGION=bom1
DOCKER_NETWORK_DISABLED=true
EXECUTION_TIMEOUT_MS=15000
DOCKER_IMAGE_PULL_TIMEOUT_MS=180000
EXECUTION_MEMORY=128m
EXECUTION_CPUS=0.5
```

`EXECUTION_MODE=local` runs code using local `python`, `node`, and `g++`.

`EXECUTION_MODE=docker` runs code inside Docker containers using the language images configured in `src/modules/language/language.config.js`.

## API Routes

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/health` | API health check |
| `POST` | `/api/auth/register` | Register a user |
| `POST` | `/api/auth/login` | Login and receive JWT |
| `GET` | `/api/auth/me` | Get current authenticated user |
| `GET` | `/api/executions/languages` | List supported languages |
| `POST` | `/api/executions/run` | Execute submitted code |
| `GET` | `/api/executions/history` | Get authenticated user's execution history |

## Run Code Request

```json
{
  "language": "python",
  "code": "s = input().strip()\nprint(s.upper())",
  "stdin": "coderank"
}
```

Successful response:

```json
{
  "statusCode": 200,
  "success": true,
  "message": "Code executed",
  "data": {
    "language": "python",
    "stdout": "CODERANK\n",
    "stderr": "",
    "status": "success",
    "exitCode": 0,
    "durationMs": 120,
    "error": "",
    "runner": "local"
  }
}
```

## Database Collections

### users

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key |
| `name` | String | Required |
| `email` | String | Required, unique, lowercase |
| `passwordHash` | String | Required, excluded by default |
| `role` | String | `user` or `admin` |
| `createdAt` | Date | Auto-generated |
| `updatedAt` | Date | Auto-generated |

### executions

| Field | Type | Notes |
| --- | --- | --- |
| `_id` | ObjectId | Primary key |
| `user` | ObjectId | References `users`, nullable for guest runs |
| `language` | String | Required, indexed |
| `code` | String | Submitted source code |
| `stdin` | String | Input passed to the program |
| `stdout` | String | Program output |
| `stderr` | String | Program error output |
| `status` | String | `success`, `runtime_error`, `timeout`, or `system_error` |
| `exitCode` | Number | Process exit code |
| `durationMs` | Number | Execution duration |
| `error` | String | Execution error message |
| `runner` | String | `local` or `docker` |
| `createdAt` | Date | Auto-generated |
| `updatedAt` | Date | Auto-generated |

## Language Configuration

Languages are registered in:

```text
src/modules/language/language.config.js
```

Each language config contains:

- `id`
- `label`
- `image`
- `fileName`
- `command`
- `localCommand`
- `extension`
- `starterCode`

Example language entry:

```js
java: {
  id: "java",
  label: "Java 21",
  image: "eclipse-temurin:21",
  fileName: "Main.java",
  command: ["sh", "-lc", "javac Main.java && java Main"],
  localCommand: ["sh", "-lc", "javac Main.java && java Main"],
  extension: ".java",
  starterCode: "public class Main { public static void main(String[] args) { System.out.println(\"Hello\"); } }",
}
```

## Project Structure

```text
src/
  config/
    db.js
    docker.js
    env.js
  middlewares/
    auth.middleware.js
    error.middleware.js
    rateLimit.middleware.js
    validate.middleware.js
  modules/
    auth/
      auth.controller.js
      auth.routes.js
      auth.service.js
      user.model.js
    execution/
      docker-runner.js
      execution.controller.js
      execution.model.js
      execution.routes.js
      execution.service.js
    language/
      language.config.js
  utils/
    ApiError.js
    ApiResponse.js
    logger.js
  app.js
  server.js
public/
  app.js
  index.html
  styles.css
docs/
  hld-diagram.svg
  code-execution-flow.svg
  db-schema.svg
```
