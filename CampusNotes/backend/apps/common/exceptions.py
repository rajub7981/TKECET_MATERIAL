import logging

from django.db import IntegrityError
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import exception_handler

logger = logging.getLogger("apps")


def api_exception_handler(exc, context):
    """Normalise errors to {"detail": "...", "errors": {...}} and never leak internals."""
    response = exception_handler(exc, context)
    if response is None:
        if isinstance(exc, IntegrityError):
            return Response(
                {"detail": "This record conflicts with an existing one (duplicate or still in use)."},
                status=status.HTTP_409_CONFLICT,
            )
        logger.exception("Unhandled API error", exc_info=exc)
        return Response({"detail": "Unexpected server error."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    data = response.data
    if isinstance(data, dict) and "detail" in data and len(data) == 1:
        return response
    if response.status_code == 400:
        response.data = {"detail": "Please correct the highlighted fields.", "errors": data}
    return response
