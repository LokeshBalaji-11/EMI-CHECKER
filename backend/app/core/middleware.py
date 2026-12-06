from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.responses import Response

from .config import settings
from .errors import AppError


class RequestSizeLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        content_length = request.headers.get("content-length")
        if content_length and int(content_length) > settings.max_request_size:
            raise AppError(
                code="PAYLOAD_TOO_LARGE",
                message="Request body exceeds maximum allowed size",
                status_code=413,
            )
        response = await call_next(request)
        return response
