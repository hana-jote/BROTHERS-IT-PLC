import secrets
import string

REFERENCE_ALPHABET = string.ascii_uppercase + string.digits
BASIS_POINTS_DENOMINATOR = 10_000


def generate_reference(prefix: str, length: int = 8) -> str:
    return prefix + "".join(secrets.choice(REFERENCE_ALPHABET) for _ in range(length))


def basis_points_of(amount_minor: int, basis_points: int) -> int:
    """Return the fee in minor units, rounded down so the organizer is never over-charged."""
    return amount_minor * basis_points // BASIS_POINTS_DENOMINATOR
