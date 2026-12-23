"""Safe HTTP-mapped exception classes for Human-in-the-Loop Approval & Escalation."""

from fastapi import status

from app.core.exceptions import AppAPIError


class ApprovalDisabledError(AppAPIError):
    """Raised when human approval workflows are disabled by configuration."""

    def __init__(self, message: str = "Human approval system is currently disabled.") -> None:
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            code="APPROVAL_SYSTEM_DISABLED",
            message=message,
        )


class ApprovalNotFoundError(AppAPIError):
    """Raised when an approval request does not exist or has been evicted."""

    def __init__(self, message: str = "Approval request was not found.") -> None:
        super().__init__(
            status_code=status.HTTP_404_NOT_FOUND,
            code="APPROVAL_NOT_FOUND",
            message=message,
        )


class ApprovalUnauthorizedError(AppAPIError):
    """Raised when caller lacks a valid development reviewer session."""

    def __init__(
        self,
        message: str = "Valid development reviewer authorization is required.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_401_UNAUTHORIZED,
            code="APPROVAL_UNAUTHORIZED",
            message=message,
        )


class ApprovalForbiddenError(AppAPIError):
    """Raised when reviewer lacks required permission or tries accessing unauthorized scope."""

    def __init__(
        self,
        message: str = "Reviewer does not have permission for this approval action.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            code="APPROVAL_FORBIDDEN",
            message=message,
        )


class ApprovalConflictError(AppAPIError):
    """Raised on invalid transitions, duplicate decisions, or concurrent modification."""

    def __init__(
        self,
        message: str = "Approval state transition is not permitted.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_409_CONFLICT,
            code="APPROVAL_CONFLICT",
            message=message,
        )


class ApprovalExpiredError(AppAPIError):
    """Raised when attempting to decide or execute an expired approval request."""

    def __init__(self, message: str = "Approval request has expired.") -> None:
        super().__init__(
            status_code=status.HTTP_410_GONE,
            code="APPROVAL_EXPIRED",
            message=message,
        )


class ApprovalInvalidatedError(AppAPIError):
    """Raised when action fingerprint, plan version, or parameters no longer match."""

    def __init__(
        self,
        message: str = "Approval request was invalidated because underlying plan data changed.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_409_CONFLICT,
            code="APPROVAL_INVALIDATED",
            message=message,
        )


class ApprovalValidationError(AppAPIError):
    """Raised when rejection/revision feedback or action validation fails."""

    def __init__(self, message: str = "Approval validation failed.") -> None:
        super().__init__(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            code="APPROVAL_VALIDATION_ERROR",
            message=message,
        )


class ApprovalLimitExceededError(AppAPIError):
    """Raised when pending requests per session or concurrent executions hit caps."""

    def __init__(
        self,
        message: str = "Approval limit exceeded. Please resolve pending requests first.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            code="APPROVAL_LIMIT_EXCEEDED",
            message=message,
        )


class ApprovalExecutionBlockedError(AppAPIError):
    """Raised by the fail-closed execution guard when pre-execution checks fail."""

    def __init__(
        self,
        message: str = "Execution guard blocked this operation.",
    ) -> None:
        super().__init__(
            status_code=status.HTTP_403_FORBIDDEN,
            code="APPROVAL_EXECUTION_BLOCKED",
            message=message,
        )
