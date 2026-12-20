# plots-chat

A chat where you paste the readings of a lab mixing run and get back the
statistics and a chart. You ask in plain language; Claude decides which tool to
call, the tool does the maths or draws the plot, and Claude writes the answer.

This is a learning prototype, built to understand the tool-use loop end to end.
It runs on your own machine only: there is no authentication, no database and no
deployment.

## How it fits together

```
Browser            Vite dev server       Nest gateway        FastAPI service        Anthropic API
React + Redux  ->  localhost:5173   ->   127.0.0.1:3000  ->  127.0.0.1:8000    ->   Claude + tools
                   (proxy)               (validates)         (tool-use loop)
```

| Folder              | What it is                                                                 |
| ------------------- | -------------------------------------------------------------------------- |
| `mixing_assistant/` | Python. The tool-use loop, the two tools (statistics, plot) and the HTTP API |
| `gateway/`          | NestJS. Rejects malformed requests and proxies the chat and the chart images |
| `web/`              | React + Redux Toolkit. The chat UI                                          |

The service keeps no memory between requests. The browser holds the
conversation and sends the whole message list every time; the reply is
`{ "answer": "...", "plots": ["/plots/run_7.png"] }`.

## Run it

You need [uv](https://docs.astral.sh/uv/), Node.js and an Anthropic API key.

```bash
cp .env.example .env    # then paste your key into .env
```

Three terminals, all starting from the repo root:

```bash
# 1. Python service -> http://127.0.0.1:8000
uv run uvicorn mixing_assistant.api:app --reload

# 2. Gateway -> http://127.0.0.1:3000
cd gateway && npm install && npm run start:dev

# 3. UI -> http://localhost:5173
cd web && npm install && npm run dev
```

Open http://localhost:5173 and try: *"Plot run 7 with values 1, 2, 3 and tell me
the mean."*

Every message is a paid call to the Anthropic API on your key.

## The tool-use loop

`mixing_assistant/assistant.py` is the part worth reading. `ask()` sends the
conversation and the tool definitions to Claude and loops:

1. If Claude answers with text, the loop ends and that text is the answer.
2. If Claude asks for a tool, `run_tool()` runs the matching Python function and
   the result goes back to Claude as a `tool_result`.

The arguments of a tool call are written by the model, so they are treated as
untrusted input. `run_id` is forced to an integer and charts are always written
to the fixed `plots/` folder, so a prompt cannot make the service write
elsewhere. A tool that fails does not crash the request: the error goes back to
Claude as a `tool_result` with `is_error`, and Claude explains it or retries.

The files `step1_hello_claude.py` to `step4_plot.py` are the same loop built one
piece at a time. Each runs on its own:

```bash
uv run mixing_assistant/step1_hello_claude.py
```

## Run it with Docker

The same three services as containers, with nothing to install but Docker:

```bash
cp .env.example .env    # then paste your key into .env
docker compose up --build
```

Open http://localhost:8090. Only the UI is published, and only on this
machine's loopback address; the gateway and the Python service are reachable
only from the other containers.

## Checks

```bash
uv run ruff check mixing_assistant tests && uv run pytest    # Python
cd gateway && npm run lint && npm test && npm run test:e2e   # gateway
cd web && npm run lint && npm test                           # UI
```

No test calls the Anthropic API: the Python tests replace the client with
scripted replies, and the gateway tests replace the Python service. GitHub
Actions runs all of the above and builds the three images on every push and
pull request (`.github/workflows/ci.yml`).

## Known limits

- Charts are named after the run id, so two runs with the same id overwrite each
  other, and concurrent requests can interfere with each other's chart.
- There is no cap on tool rounds per request and no request timeout.
- CI builds the images but does not publish or deploy them.

## License

MIT. See [LICENSE](LICENSE).
