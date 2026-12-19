# How to get an honest Red-Green-Refactor history

The assessment wants to *see* TDD in your commit history. A finished project dropped into one
commit shows nothing, and back-dating or faking commits would be dishonest and easy to spot.
The reliable way is to **rebuild the backend in the order below**, typing or pasting each piece
yourself, and commit after every red and green step. Read each file as you add it so you can
explain it in the interview.

Start a **new, empty repository** (its first commit must be dated after you received the
assessment). For every commit that used AI output, add the trailer (two blank lines before it):

```
Co-authored-by: Claude <noreply@anthropic.com>
```

For each step: add the test file -> run `pytest`, confirm it **fails** -> commit `test: ...` ->
add the implementation -> confirm it **passes** -> commit `feat: ...` -> tidy up -> commit `refactor: ...`.

| # | Test file (RED) | Implementation (GREEN) |
|---|---|---|
| 0 | - | chore: scaffold (`config/settings.py`, `requirements.txt`, `pytest.ini`, `conftest.py`) |
| 1 | `accounts/tests/test_auth.py` | `accounts/models.py` (custom user), `serializers.py`, `views.py`, `urls.py`, `AUTH_USER_MODEL` + throttle rates in settings |
| 2 | `events/tests/test_event_api.py` (list + create + duplicate code) | `events/models.py`, `serializers.py`, `permissions.py`, `views.py`, `urls.py` |
| 3 | rest of `test_event_api.py` (update, delete, include_past) | detail view, `visible_events` |
| 4 | `events/tests/test_event_search.py` | `events/filters.py`, `EventSearchView` |
| 5 | `events/tests/test_add_seats.py` | `events/services.py`, `AddSeatsView`, `config/exceptions.py` |
| 6 | `bookings/tests/test_booking.py` | `bookings/models.py`, `services.book_tickets`, serializers, view |
| 7 | `bookings/tests/test_cancel.py` | `services.cancel_booking`, cancel view |
| 8 | `bookings/tests/test_my_bookings.py` | `MyBookingsView`, `can_cancel` |
| 9 | `events/tests/test_seed_and_models.py` | `seed_demo` command |

Frontend: commit in logical slices (API client + auth, events page, booking modal, My bookings,
admin console), with `src/test/*` added alongside the components they cover.

Finally: add screenshots, finish the **My AI Usage** section in your own words, copy your
unedited chat exports into `prompts/`, and update the README test report.
