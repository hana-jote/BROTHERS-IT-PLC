from rest_framework.exceptions import APIException
from rest_framework.views import exception_handler


class ConflictError(APIException):
    status_code = 409
    default_detail = "The request conflicts with the current state of the resource."
    default_code = "conflict"


class UnprocessableError(APIException):
    status_code = 422
    default_detail = "The request cannot be processed in the current state."
    default_code = "unprocessable"


def api_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return None

    payload = response.data
    if isinstance(payload, dict) and "detail" in payload:
        message = str(payload["detail"])
        details = {}
    else:
        message = "Request validation failed."
        details = payload

    response.data = {
        "error": {
            "code": getattr(exc, "default_code", "error"),
            "message": message,
            "details": details,
        }
    }
    return response
