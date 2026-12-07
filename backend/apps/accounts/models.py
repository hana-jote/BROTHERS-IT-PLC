from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models
from django.db.models import Q


class Role(models.TextChoices):
    ATTENDEE = "attendee", "Attendee"
    ORGANIZER = "organizer", "Organizer"
    POS = "pos", "Point of sale"
    SCANNER = "scanner", "Scanner"
    ADMIN = "admin", "Administrator"


STAFF_ROLES = (Role.POS, Role.SCANNER)


class UserManager(BaseUserManager):
    use_in_migrations = True

    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError("An email address is required.")
        user = self.model(email=self.normalize_email(email).lower(), **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("role", Role.ADMIN)
        return self.create_user(email, password, **extra_fields)


class User(AbstractUser):
    username = None
    email = models.EmailField(unique=True)
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.ATTENDEE, db_index=True)
    phone = models.CharField(max_length=32, blank=True)
    organizer = models.ForeignKey(
        "accounts.OrganizerProfile",
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="staff_members",
        help_text="Organizer who manages this point-of-sale or scanner account.",
    )

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []
    objects = UserManager()

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=~Q(role__in=[Role.POS, Role.SCANNER]) | Q(organizer__isnull=False),
                name="staff_account_requires_organizer",
            ),
        ]

    def __str__(self) -> str:
        return self.email


class OrganizerStatus(models.TextChoices):
    PENDING = "pending", "Pending approval"
    APPROVED = "approved", "Approved"
    REJECTED = "rejected", "Rejected"


class OrganizerProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.PROTECT, related_name="organizer_profile")
    organization_name = models.CharField(max_length=160)
    status = models.CharField(max_length=20, choices=OrganizerStatus.choices, default=OrganizerStatus.PENDING, db_index=True)
    review_notes = models.TextField(blank=True)
    reviewed_by = models.ForeignKey(
        User, null=True, blank=True, on_delete=models.PROTECT, related_name="reviewed_organizers"
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return self.organization_name

    @property
    def is_approved(self) -> bool:
        return self.status == OrganizerStatus.APPROVED
