# web

Browser UI for the mixing assistant: a chat log where you paste a run's
readings and get back the numbers and the chart.

React + TypeScript + Redux Toolkit, built with Vite.

## Run it

The UI needs the other two services running. Three terminals:

```bash
# 1. Python service (from the repo root) -> http://127.0.0.1:8000
uv run uvicorn mixing_assistant.api:app --reload

# 2. Nest gateway -> http://localhost:3000
cd gateway && npm run start:dev

# 3. This UI -> http://localhost:5173
cd web && npm install && npm run dev
```

The browser only talks to Vite, which forwards `/chat` and `/plots` to the
gateway (see `vite.config.ts`). Set `GATEWAY_URL` to point at a gateway on
another address.

## How the state works

All chat state lives in one Redux slice, `src/chatSlice.ts`:

- `messages` is the conversation. The backend keeps no memory, so every request
  sends the whole list.
- `sendMessage` is the only async action. `pending` adds the user's message,
  `fulfilled` adds the answer and its charts, `rejected` removes the unanswered
  message and stores the cause.

## Scripts

| Command         | What it does                         |
| --------------- | ------------------------------------ |
| `npm run dev`   | Dev server with hot reload           |
| `npm test`      | Unit tests for the chat slice        |
| `npm run build` | Type-check and build to `dist/`      |
| `npm run lint`  | Lint with oxlint                     |
