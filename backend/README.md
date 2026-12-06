# Backend

Stateless FastAPI service. Nothing is persisted. Uploads are processed in memory and discarded.

## Architecture

- `app/main.py`: FastAPI app, middleware, exception handlers.
- `app/api/v1/`: Versioned API routes.
- `app/core/`: Config, logging, masking, error envelope, rate limiting, request size limit.
- `app/models/`: Pydantic models.
- `app/services/`: Business logic.
- `app/rules/`: Domain rules.
- `app/llm/`: LLM integrations.
- `app/content/`: Static content.
- `tests/`: Pytest tests.
- `fixtures/`: Test fixtures.

## Conventions

- Python 3.12, Pydantic v2.
- JSON logging that never logs request bodies or PII.
- One error envelope: `{"error": {"code": str, "message": str, "details": any}}`.
- Mask account numbers (keep last 4), phone, email, PAN, Aadhaar, UPI IDs via `app.core.masking`.
- Env-driven config via `pydantic-settings`.
- Rate limiting via `slowapi`.
- Request size limit via middleware.

## Commands

```bash
make run      # Start dev server
make test     # Run tests
make lint     # Run ruff and mypy
make openapi  # Print OpenAPI schema
```

## Docker

```bash
docker build -t backend .
docker run -p 8000:8000 backend
```
