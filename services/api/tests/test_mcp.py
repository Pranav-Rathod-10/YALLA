"""Yalla for AI assistants (YAL-071): the real MCP endpoint over HTTP, with local passes."""

import asyncio
import uuid
from collections.abc import AsyncIterator, Awaitable, Callable
from datetime import datetime, timedelta
from typing import Any

import jwt
import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_otp_store
from app.core.config import get_settings
from app.core.security import create_agent_token
from app.main import create_app
from app.mcp.auth import SCOPES
from app.schemas.place import PlaceOut
from app.services.geo import LatLng
from app.services.matching import match
from tests.conftest import Login
from tests.factories import add_places
from tests.test_trips import TOMORROW, trip_body

Call = Callable[..., Awaitable[Any]]
AGENT = "https://claude.ai/oauth/client"


@pytest.fixture
async def client(otp_store: Any) -> AsyncIterator[AsyncClient]:
    app = create_app()
    app.dependency_overrides[get_otp_store] = lambda: otp_store
    # The lifespan must start and stop in one task, and pytest runs fixtures in several.
    ready, done = asyncio.Event(), asyncio.Event()

    async def serve() -> None:
        async with app.router.lifespan_context(app):
            ready.set()
            await done.wait()

    server = asyncio.create_task(serve())
    await ready.wait()
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://localhost:8000") as c:
        yield c
    done.set()
    await server


async def rpc(client: AsyncClient, token: str | None, method: str, params: Any = None) -> Any:
    headers = {
        "accept": "application/json, text/event-stream",
        "mcp-protocol-version": "2025-11-25",
    }
    if token:
        headers["authorization"] = f"Bearer {token}"
    body = {"jsonrpc": "2.0", "id": 1, "method": method, "params": params or {}}
    return await client.post("/mcp", json=body, headers=headers)


@pytest.fixture
def agent(client: AsyncClient) -> Callable[..., Awaitable[Call]]:
    """An assistant for a signed-in person. Calls return the data, or the error text."""

    async def _agent(headers: dict[str, str], scopes: list[str] | None = None) -> Call:
        me = (await client.get("/v1/me", headers=headers)).json()
        token = create_agent_token(uuid.UUID(me["id"]), AGENT, scopes or SCOPES)

        async def call(tool: str, **arguments: Any) -> Any:
            r = await rpc(client, token, "tools/call", {"name": tool, "arguments": arguments})
            if r.status_code != 200:
                return r.status_code
            result = r.json()["result"]
            if result.get("isError"):
                return result["content"][0]["text"]
            data = result["structuredContent"]
            return data["result"] if set(data) == {"result"} and "ride_id" not in data else data

        return call

    return _agent


async def test_needs_a_pass_and_says_where_to_sign_in(client: AsyncClient, login: Login) -> None:
    r = await rpc(client, None, "tools/list")
    assert r.status_code == 401
    assert "/.well-known/oauth-protected-resource/mcp" in r.headers["www-authenticate"]
    about = (await client.get("/.well-known/oauth-protected-resource/mcp")).json()
    assert about["resource"] == "http://localhost:8000/mcp"

    # A normal sign-in is not an agent pass, and an agent pass is not a sign-in.
    headers = await login()
    session_token = headers["Authorization"].removeprefix("Bearer ")
    assert (await rpc(client, session_token, "tools/list")).status_code == 401
    me = (await client.get("/v1/me", headers=headers)).json()
    pass_ = create_agent_token(uuid.UUID(me["id"]), AGENT, SCOPES)
    r = await client.get("/v1/me", headers={"Authorization": f"Bearer {pass_}"})
    assert r.status_code == 401
    forged = jwt.encode(jwt.decode(pass_, options={"verify_signature": False}), "x" * 32)
    assert (await rpc(client, forged, "tools/list")).status_code == 401


async def test_local_passes_are_off_in_production(
    client: AsyncClient, login: Login, monkeypatch: pytest.MonkeyPatch
) -> None:
    me = (await client.get("/v1/me", headers=await login())).json()
    token = create_agent_token(uuid.UUID(me["id"]), AGENT, SCOPES)
    assert (await rpc(client, token, "tools/list")).status_code == 200
    monkeypatch.setattr(get_settings(), "env", "prod")
    assert (await rpc(client, token, "tools/list")).status_code == 401


async def test_tools_are_described_and_marked(client: AsyncClient, login: Login) -> None:
    me = (await client.get("/v1/me", headers=await login())).json()
    token = create_agent_token(uuid.UUID(me["id"]), AGENT, SCOPES)
    tools = {
        t["name"]: t for t in (await rpc(client, token, "tools/list")).json()["result"]["tools"]
    }
    assert len(tools) == 21
    assert all(t["description"] for t in tools.values())
    assert tools["find_rides"]["annotations"]["readOnlyHint"] is True
    assert tools["delete_trip"]["annotations"]["destructiveHint"] is True


async def test_finds_the_best_ride_from_home_and_books_it(
    client: AsyncClient, session: AsyncSession, login: Login, agent: Any
) -> None:
    places = await add_places(session)
    hosts = [await login(f"+91980000001{n}", name=f"Host {n}") for n in range(3)]

    async def post(n: int, frm: str, start: str, **extra: object) -> str:
        body = trip_body(places, frm, "Vagator", window_start=start, joining="instant", **extra)
        r = await client.post("/v1/trips", json=body, headers=hosts[n])
        return str(r.json()["id"])

    at_the_door_late = await post(0, "Candolim", "10:30")
    best = await post(1, "Panjim", "09:10", checkpoint_ids=[str(places["Candolim"].id)])
    farther = await post(2, "Calangute", "09:00")

    rider = await login(name="Asha")
    call = await agent(rider)
    when = f"{TOMORROW}T09:00:00"
    assert "not saved" in await call("find_rides", to_place="Vagator", leave_around=when)
    assert (await call("save_place", name="Home", place="Candolim, Goa"))["name"] == "home"

    found = await call("find_rides", to_place="Vagator", leave_around=when)
    assert [r["ride_id"] for r in found["rides"]] == [best, farther, at_the_door_late]
    top = found["rides"][0]
    assert top["get_in_at"].startswith("Candolim")  # joins at a checkpoint
    assert (top["walk_to_pickup_km"], top["minutes_from_wanted_time"], top["score"]) == (0, 10, 10)

    booked = await call("book_ride", ride_id=best)
    assert (booked["result"], booked["you_are"]) == ("booked", "traveller")
    assert (await call("book_ride", ride_id=best))["result"] == "already done"
    assert "already have a trip" in await call("book_ride", ride_id=farther)
    assert [r["ride_id"] for r in (await call("my_rides"))["rides"]] == [best]
    assert (await call("cancel_booking", ride_id=best)) == "cancelled"

    # Only what happened is in the log: the refused booking is not there.
    log = (await client.get("/v1/me/agents", headers=rider)).json()
    assert [a["tool"] for a in log["actions"]] == ["cancel_booking", "book_ride", "save_place"]
    assert log["agents"][0]["name"] == "claude.ai"


async def test_each_permission_is_checked(
    client: AsyncClient, session: AsyncSession, login: Login, agent: Any
) -> None:
    places = await add_places(session)
    host = await login(name="Pranav R")
    body = trip_body(places, "Panjim", "Vagator", joining="instant")
    ride = (await client.post("/v1/trips", json=body, headers=host)).json()["id"]
    call = await agent(await login("+919800000002"), ["yalla:read"])
    assert (await call("get_ride", ride_id=ride))["ride_id"] == ride
    for tool, scope, arguments in (
        ("book_ride", "book", {"ride_id": ride}),
        ("send_message", "chat", {"ride_id": ride, "text": "hi"}),
        ("delete_trip", "host", {"ride_id": ride}),
        ("update_profile", "profile", {"name": "X"}),
    ):
        assert f"needs the yalla:{scope} permission" in await call(tool, **arguments)
    # Without read nothing works at all.
    assert await (await agent(host, ["yalla:book"]))("get_ride", ride_id=ride) == 403
    # Full permissions still only reach your own trips.
    other = await agent(await login("+919800000003"))
    assert "Only the host" in await other("delete_trip", ride_id=ride)
    assert "Only people on the trip" in await other("read_chat", ride_id=ride)


async def test_hosting_through_an_agent(
    client: AsyncClient, session: AsyncSession, login: Login, agent: Any
) -> None:
    await add_places(session)
    host, rider = await login(name="Pranav R"), await login("+919800000002", name="Asha")
    call = await agent(host)
    posted = await call(
        "post_trip",
        from_place="Panjim",
        to_place="Vagator",
        checkpoints=["Calangute"],
        day=TOMORROW,
        leave_at="18:00",
        seats=1,
    )
    ride = posted["ride_id"]
    assert (posted["result"], posted["checkpoints"]) == ("posted", ["Calangute"])
    await client.post(f"/v1/trips/{ride}/requests", json={"message": "Hi"}, headers=rider)
    [waiting] = await call("join_requests", ride_id=ride)
    assert waiting["from"] == "Asha"
    done = await call("decide_request", request_id=waiting["request_id"], decision="accept")
    assert done == "accepted"
    edited = await call("edit_trip", ride_id=ride, checkpoints=[], cost_per_person_rupees=150)
    assert (edited["checkpoints"], edited["cost_per_person_rupees"]) == ([], 150)
    assert "closer to the departure" in await call("start_ride", ride_id=ride)
    assert (await call("delete_trip", ride_id=ride)) == "deleted"


async def test_chat_is_labelled_unless_switched_off(
    client: AsyncClient,
    session: AsyncSession,
    login: Login,
    agent: Any,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    places = await add_places(session)
    host = await login(name="Pranav R")
    body = trip_body(places, "Panjim", "Vagator")
    ride = (await client.post("/v1/trips", json=body, headers=host)).json()["id"]
    call = await agent(host)
    assert (await call("send_message", ride_id=ride, text=" On my way ")) == "sent"
    assert "text" in await call("send_message", ride_id=ride, text="  ")
    url = f"/v1/trips/{ride}/messages"
    await client.post(url, json={"text": "typed"}, headers=host)
    shown = [(m["text"], m["via_ai"]) for m in (await client.get(url, headers=host)).json()]
    assert shown == [("On my way", True), ("typed", False)]

    guest = await agent(await login("+919800000002"))
    question = (await guest("ask_host", ride_id=ride, question="Is there AC?"))["question_id"]
    await call("reply_to_question", ride_id=ride, question_id=question, answer="Yes")
    [q] = (await client.get(f"/v1/trips/{ride}/queries", headers=host)).json()
    assert (q["reply"], q["via_ai"], q["reply_via_ai"]) == ("Yes", True, True)

    monkeypatch.setattr(get_settings(), "show_sent_with_ai", False)
    assert not any(m["via_ai"] for m in (await client.get(url, headers=host)).json())


async def test_daily_limits_and_disconnect(
    client: AsyncClient,
    session: AsyncSession,
    login: Login,
    agent: Any,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    places = await add_places(session)
    host, rider = await login(), await login("+919800000002")
    rides = []
    for start in ("08:00", "12:00", "16:00"):
        body = trip_body(places, "Panjim", "Vagator", window_start=start)
        rides.append((await client.post("/v1/trips", json=body, headers=host)).json()["id"])
    monkeypatch.setattr(get_settings(), "agent_daily_bookings", 2)
    call = await agent(rider)
    for ride in rides[:2]:
        assert (await call("book_ride", ride_id=ride))["result"] == "requested"
    assert "2 bookings a day" in await call("book_ride", ride_id=rides[2])
    # The person can still book in the app.
    r = await client.post(f"/v1/trips/{rides[2]}/requests", json={}, headers=rider)
    assert r.status_code == 201

    params = {"client_id": AGENT}
    assert (await client.delete("/v1/me/agents", params=params, headers=rider)).status_code == 204
    assert await call("my_rides") == 401
    assert await (await agent(rider))("my_rides") == 401  # a newer pass does not get around it
    assert (await client.get("/v1/me/agents", headers=rider)).json()["agents"][0]["disconnected"]
    await client.put("/v1/me/agents", params=params, headers=rider)
    assert len((await call("my_rides"))["waiting_for_host"]) == 3


async def test_profile_photo_and_saved_places(
    client: AsyncClient, session: AsyncSession, login: Login, agent: Any
) -> None:
    places = await add_places(session)
    headers = await login()
    call = await agent(headers)
    photo = "https://example.com/me.jpg"
    assert (await call("update_profile", name="Asha", photo_url=photo)) == "updated"
    profile = await call("get_profile")
    assert (profile["name"], profile["photo_url"]) == ("Asha", photo)
    assert "avatar_url" in await call("update_profile", photo_url="http://example.com/x.jpg")

    url = "/v1/me/places"
    for label, name in (("Work", "Margao"), (" my  gym ", "Anjuna"), ("HOME", "Panjim")):
        r = await client.put(
            f"{url}/{label}", json={"place_id": str(places[name].id)}, headers=headers
        )
        assert r.status_code == 200, r.text
    saved = (await client.get(url, headers=headers)).json()
    assert [(s["label"], s["place"]["name"]) for s in saved] == [
        ("home", "Panjim"),
        ("gym", "Anjuna"),
        ("work", "Margao"),
    ]
    found = await call("find_rides", to_place="my gym", from_place="my home")
    assert found["searched"]["to"].startswith("Anjuna")
    assert (await client.delete(f"{url}/work", headers=headers)).status_code == 204
    assert (await client.delete(f"{url}/work", headers=headers)).status_code == 404


def test_arrive_by_prefers_the_latest_ride_that_makes_it() -> None:
    ten = datetime.fromisoformat("2027-01-05T10:00:00+05:30")

    def place(lat: float) -> PlaceOut:
        return PlaceOut(
            id=uuid.uuid4(), name="", address="", city="", timezone="UTC", lat=lat, lng=73.8
        )

    def trip(arrives: datetime | None) -> Any:
        class T:
            from_place, checkpoints, to_place, arrives_at = place(18.5), [], place(18.6), arrives

        return T()

    ends = LatLng(18.5, 73.8), LatLng(18.6, 73.8), None, ten
    assert match(trip(ten + timedelta(minutes=1)), *ends) is None
    assert match(trip(None), *ends) is None
    good = match(trip(ten - timedelta(minutes=15)), *ends)
    assert good is not None and (good.minutes_off, good.score) == (15, 15)


async def test_own_car_through_an_agent(
    client: AsyncClient, session: AsyncSession, login: Login, agent: Any
) -> None:
    """The person confirms their car in the app, never through an assistant."""
    places = await add_places(session)
    host = await login(name="Pranav R")
    call = await agent(host)
    ride: dict[str, Any] = {
        "from_place": "Panjim",
        "to_place": "Margao",
        "day": TOMORROW,
        "leave_at": "18:00",
        "own_car": True,
        "car": "White Swift",
    }
    assert "driving licence" in await call("post_trip", **ride, cost_per_person_rupees=50)
    first = {
        "ride_type": "own_car",
        "from_place_id": str(places["Panjim"].id),
        "to_place_id": str(places["Vagator"].id),
        "depart_date": TOMORROW,
        "window_start": "08:00",
        "window_minutes": 30,
        "passenger_seats": 2,
        "cost_per_person": 0,
        "car_confirmed": True,
    }
    assert (await client.post("/v1/trips", json=first, headers=host)).status_code == 201
    assert "price" in await call("post_trip", **ride)
    assert "The most you can ask" in await call("post_trip", **ride, cost_per_person_rupees=900)
    posted = await call("post_trip", **ride, cost_per_person_rupees=50)
    assert (posted["result"], posted["vehicle"]) == ("posted", "White Swift")
    assert "own car" in posted["kind"]
