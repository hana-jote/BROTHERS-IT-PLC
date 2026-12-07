from rest_framework.permissions import BasePermission

from apps.accounts.models import OrganizerProfile, Role


def organizer_profile_for(user) -> OrganizerProfile | None:
    if not user.is_authenticated or user.role != Role.ORGANIZER:
        return None
    return OrganizerProfile.objects.filter(user=user).first()


class RolePermission(BasePermission):
    allowed_roles: tuple[str, ...] = ()

    def has_permission(self, request, view) -> bool:
        user = request.user
        return bool(user and user.is_authenticated and user.role in self.allowed_roles)


class IsAttendee(RolePermission):
    allowed_roles = (Role.ATTENDEE,)


class IsAdmin(RolePermission):
    allowed_roles = (Role.ADMIN,)


class IsPosStaff(RolePermission):
    allowed_roles = (Role.POS,)


class IsScanner(RolePermission):
    allowed_roles = (Role.SCANNER,)


class IsApprovedOrganizer(BasePermission):
    def has_permission(self, request, view) -> bool:
        profile = organizer_profile_for(request.user)
        return profile is not None and profile.is_approved


class IsOrganizerOrAdmin(BasePermission):
    def has_permission(self, request, view) -> bool:
        return request.user.is_authenticated and (
            request.user.role == Role.ADMIN or organizer_profile_for(request.user) is not None
        )
