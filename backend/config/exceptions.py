"""Domain-level errors and the DRF exception handler that turns them into responses."""
from rest_framework.response import Response
from rest_framework.views import exception_handler


class DomainError(Exception):
    """
    Base class for business-rule violations.

    Services raise these instead of HTTP-specific exceptions so the business
    layer stays independent of the web framework. The handler below maps each
    error to a response of the form ``{"detail": "<clear message>"}``.
    """

    status_code = 400
    default_message = "The request could not be processed."

    def __init__(self, message=None):
        self.message = message or self.default_message
        super().__init__(self.message)


def api_exception_handler(exc, context):
    """Render DomainError as JSON; defer everything else to DRF's default handler."""
    if isinstance(exc, DomainError):
        return Response({"detail": exc.message}, status=exc.status_code)
    return exception_handler(exc, context)
