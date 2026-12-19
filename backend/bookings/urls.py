from django.urls import path

from .views import BookTicketsView, CancelBookingView, MyBookingsView

urlpatterns = [
    path("events/<int:pk>/book", BookTicketsView.as_view(), name="event-book"),
    path("bookings/me", MyBookingsView.as_view(), name="my-bookings"),
    path("bookings/<int:pk>/cancel", CancelBookingView.as_view(), name="booking-cancel"),
]
