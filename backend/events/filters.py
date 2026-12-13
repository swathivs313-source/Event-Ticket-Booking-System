"""Search / filter definitions for events."""
import django_filters
from django.db.models import Q

from .models import Event


class EventFilter(django_filters.FilterSet):
    """
    Query-string filters, all optional and combinable:
    ?q=  ?name=  ?venue=  ?category=  ?date_from=YYYY-MM-DD  ?date_to=YYYY-MM-DD
    ?min_price=  ?max_price=
    """

    q = django_filters.CharFilter(method="filter_q", help_text="Matches name, venue or code")
    name = django_filters.CharFilter(field_name="name", lookup_expr="icontains")
    venue = django_filters.CharFilter(field_name="venue", lookup_expr="icontains")
    category = django_filters.ChoiceFilter(choices=Event.Category.choices)
    date_from = django_filters.DateFilter(field_name="starts_at", lookup_expr="date__gte")
    date_to = django_filters.DateFilter(field_name="starts_at", lookup_expr="date__lte")
    min_price = django_filters.NumberFilter(field_name="ticket_price", lookup_expr="gte")
    max_price = django_filters.NumberFilter(field_name="ticket_price", lookup_expr="lte")

    class Meta:
        model = Event
        fields = []

    def filter_q(self, queryset, name, value):
        return queryset.filter(
            Q(name__icontains=value) | Q(venue__icontains=value) | Q(code__icontains=value)
        )
