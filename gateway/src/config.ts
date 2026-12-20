// Base URL of the Python FastAPI service that holds the AI brain.
export const PYTHON_SERVICE_URL =
  process.env.PYTHON_SERVICE_URL ?? 'http://127.0.0.1:8000';
