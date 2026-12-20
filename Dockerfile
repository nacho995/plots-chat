# Python service: the tool-use loop behind a FastAPI endpoint.
FROM python:3.13-slim

COPY --from=ghcr.io/astral-sh/uv:0.11.25 /uv /bin/uv

WORKDIR /app

# Dependencies first: this layer is rebuilt only when the lock file changes.
COPY pyproject.toml uv.lock .python-version ./
RUN uv sync --frozen --no-dev --compile-bytecode

COPY mixing_assistant ./mixing_assistant

# Run unprivileged. The process only needs to write charts and matplotlib's
# font cache.
RUN useradd --create-home app && mkdir plots && chown app plots
USER app
ENV PATH="/app/.venv/bin:$PATH" \
    MPLCONFIGDIR=/tmp/matplotlib

EXPOSE 8000
# 0.0.0.0 so the gateway container can reach it. The port is not published to
# the host: see compose.yaml.
CMD ["uvicorn", "mixing_assistant.api:app", "--host", "0.0.0.0", "--port", "8000"]
