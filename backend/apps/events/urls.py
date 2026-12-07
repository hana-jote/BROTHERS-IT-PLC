from django.urls import path
from rest_framework.routers import DefaultRouter

from apps.events.saved_views import SavedEventDetailView, SavedEventListCreateView
from apps.events.views import (
    CancelEventView,
    EventViewSet,
    PublishEventView,
    StaffDetailView,
    StaffListCreateView,
    TicketTypeDetailView,
    TicketTypeListCreateView,
)

router = DefaultRouter(trailing_slash=True)
router.register("events", EventViewSet, basename="event")

urlpatterns = [
    *router.urls,
    path("events/<int:pk>/publish/", PublishEventView.as_view(), name="event-publish"),
    path("events/<int:pk>/cancel/", CancelEventView.as_view(), name="event-cancel"),
    path("events/<int:pk>/ticket-types/", TicketTypeListCreateView.as_view(), name="event-ticket-types"),
    path("ticket-types/<int:pk>/", TicketTypeDetailView.as_view(), name="ticket-type-detail"),
    path("organizer/staff/", StaffListCreateView.as_view(), name="organizer-staff"),
    path("organizer/staff/<int:pk>/", StaffDetailView.as_view(), name="organizer-staff-detail"),
    path("saved-events/", SavedEventListCreateView.as_view(), name="saved-events"),
    path("saved-events/<int:event_id>/", SavedEventDetailView.as_view(), name="saved-event-detail"),
]
