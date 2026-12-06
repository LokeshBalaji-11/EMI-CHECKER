.PHONY: run test lint openapi

run:
	uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

test:
	pytest tests/ -v --tb=short

lint:
	ruff check app/ tests/
	mypy app/ tests/

openapi:
	python -c "import json; from app.main import app; print(json.dumps(app.openapi(), indent=2))"
