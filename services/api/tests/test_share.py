"""Public pages behind shared links (YAL-073)."""

import uuid
from datetime import UTC, datetime, timedelta

from httpx import AsyncClient
from sqlalchemy import update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Event, Trip
from tests.conftest import Login
from tests.factories import add_places
from tests.test_trips import trip_body


async def test_trip_page_needs_no_sign_in_and_hides_people(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    places = await add_places(session)
    host = await login(name="Pranav Rathod")
    body = trip_body(
        places,
        "Panjim",
        "Vagator",
        window_start="18:05",
        pickup="Flat 7, my building",
        title="<script>alert(1)</script>",
        checkpoint_ids=[str(places["Calangute"].id)],
        cost_per_person=150,
    )
    trip = (await client.post("/v1/trips", json=body, headers=host)).json()
    url = f"/t/{trip['id']}"

    r = await client.get(url)
    assert r.status_code == 200
    for shown in ("Cab from Panjim to Vagator", "6:05 PM", "Via Calangute", "₹150", "Ask to join"):
        assert shown in r.text
    assert f'href="http://localhost:5173/trips/{trip["id"]}"' in r.text
    assert 'property="og:title"' in r.text and "noindex" in r.text
    for hidden in ("Pranav", "Flat 7", "<script"):
        assert hidden not in r.text

    # Gone once it has left or was deleted, and for a made-up link.
    trip_id = uuid.UUID(trip["id"])
    late = datetime.now(UTC) - timedelta(hours=2)
    await session.execute(update(Trip).where(Trip.id == trip_id).values(departs_at=late))
    await session.commit()
    assert (await client.get(url)).status_code == 404
    r = await client.get(f"/t/{uuid.uuid4()}")
    assert r.status_code == 404 and "no longer available" in r.text


async def test_event_page_escapes_names_and_shows_the_picture(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    places = await add_places(session)
    starts = datetime(2099, 1, 5, 14, 30, tzinfo=UTC)
    picture = "https://example.com/a.jpg"
    good = Event(
        name='Beats "&" <b>Bass</b>',
        venue_place_id=places["Vagator"].id,
        starts_at=starts,
        image_url=picture,
    )
    odd = Event(
        name="Odd",
        venue_place_id=places["Vagator"].id,
        starts_at=starts,
        image_url="javascript:alert(1)",
    )
    past = Event(
        name="Past",
        venue_place_id=places["Vagator"].id,
        starts_at=datetime.now(UTC) - timedelta(days=1),
    )
    session.add_all([good, odd, past])
    await session.commit()

    page = (await client.get(f"/e/{good.id}")).text
    assert "Mon 5 Jan, 8:00 PM" in page
    assert "Beats &quot;&amp;&quot; &lt;b&gt;Bass" in page and "<b>" not in page
    assert f'<img src="{picture}"' in page and f"/social?event={good.id}" in page
    assert "javascript:" not in (await client.get(f"/e/{odd.id}")).text
    assert (await client.get(f"/e/{uuid.uuid4()}")).status_code == 404
    assert (await client.get(f"/e/{past.id}")).status_code == 404
    shown = (await client.get("/v1/events", headers=await login())).json()
    assert "Past" not in [e["name"] for e in shown]
