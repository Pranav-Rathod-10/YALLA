"""Trip Board: group chat for the host and accepted travellers (GAP-08).

Posting stays open until 48 hours after the departure window ends; after that the board is
read-only ("frozen")."""

from httpx import AsyncClient
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from tests.conftest import Login
from tests.test_requests import RIDER, RIDER2, setup_trip


async def test_members_chat_and_see_system_lines(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    trip, host = await setup_trip(client, session, login, joining="instant")
    rider = await login(RIDER, name="Meera N")
    await client.post(f"/v1/trips/{trip['id']}/requests", json={}, headers=rider)
    url = f"/v1/trips/{trip['id']}/messages"

    r = await client.post(url, json={"text": "Meet at the bus stand?"}, headers=host)
    assert r.status_code == 201, r.text
    assert (r.json()["kind"], r.json()["sender"]["name"]) == ("message", "Pranav R")
    await client.post(url, json={"text": "Yes, 5:50"}, headers=rider)

    lines = (await client.get(url, headers=rider)).json()
    assert [(m["kind"], m["text"]) for m in lines] == [
        ("system", "Meera N joined."),
        ("message", "Meet at the bus stand?"),
        ("message", "Yes, 5:50"),
    ]
    assert lines[0]["sender"] is None

    await client.delete(f"/v1/trips/{trip['id']}/membership", headers=rider)
    lines = (await client.get(url, headers=host)).json()
    assert lines[-1]["text"] == "Meera N left."


async def test_only_people_on_the_trip_can_read_or_post(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    trip, _ = await setup_trip(client, session, login)
    outsider = await login(RIDER2)
    url = f"/v1/trips/{trip['id']}/messages"
    assert (await client.get(url, headers=outsider)).status_code == 403
    r = await client.post(url, json={"text": "hi"}, headers=outsider)
    assert (r.status_code, r.json()["code"]) == (403, "forbidden")


async def test_board_freezes_48_hours_after_the_trip(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    trip, host = await setup_trip(client, session, login)
    url = f"/v1/trips/{trip['id']}/messages"
    await client.post(url, json={"text": "See you"}, headers=host)

    # Left 47 hours ago: still open. Left 3 days ago: frozen, but still readable.
    await session.execute(
        text("UPDATE trips SET departs_at = now() - interval '47 hours' WHERE id = :id"),
        {"id": trip["id"]},
    )
    await session.commit()
    assert (await client.post(url, json={"text": "Thanks!"}, headers=host)).status_code == 201

    await session.execute(
        text("UPDATE trips SET departs_at = now() - interval '3 days' WHERE id = :id"),
        {"id": trip["id"]},
    )
    await session.commit()
    r = await client.post(url, json={"text": "late"}, headers=host)
    assert (r.status_code, r.json()["code"]) == (409, "trip_completed")
    assert len((await client.get(url, headers=host)).json()) == 2
    detail = (await client.get(f"/v1/trips/{trip['id']}", headers=host)).json()
    assert detail["board_open"] is False


async def test_message_text_is_validated(
    client: AsyncClient, session: AsyncSession, login: Login
) -> None:
    trip, host = await setup_trip(client, session, login)
    url = f"/v1/trips/{trip['id']}/messages"
    assert (await client.post(url, json={"text": "  "}, headers=host)).status_code == 422
    assert (await client.post(url, json={"text": "x" * 1001}, headers=host)).status_code == 422
