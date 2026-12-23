"""Clerk session tokens (GAP-01). A local RSA key stands in for Clerk's JWKS; the API's
verification, user mapping and claim sync are real."""

import time
from typing import Any

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from httpx import AsyncClient

from app.api.deps import get_clerk_verifier
from app.core.clerk import ClerkVerifier

ISSUER = "https://example-dev.clerk.accounts.dev"
KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)


def clerk_token(**claims: Any) -> str:
    now = int(time.time())
    body = {
        "sub": "user_2abc",
        "iss": ISSUER,
        "azp": "http://localhost:5173",
        "iat": now,
        "nbf": now - 5,
        "exp": now + 60,
    } | claims
    return jwt.encode(body, KEY, algorithm="RS256", headers={"kid": "test"})


@pytest.fixture
def clerk(client: AsyncClient) -> None:
    verifier = ClerkVerifier(
        issuer=ISSUER,
        authorized_parties=["http://localhost:5173"],
        key_resolver=lambda _token: KEY.public_key(),
    )
    client._transport.app.dependency_overrides[get_clerk_verifier] = lambda: verifier  # type: ignore[attr-defined]


def bearer(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


async def test_first_request_creates_user_from_claims(client: AsyncClient, clerk: None) -> None:
    token = clerk_token(name="Meera N", email="meera@example.com", image="https://img/x.png")
    r = await client.get("/v1/me", headers=bearer(token))
    assert r.status_code == 200, r.text
    me = r.json()
    assert (me["name"], me["email"], me["avatar_url"], me["phone"]) == (
        "Meera N",
        "meera@example.com",
        "https://img/x.png",
        None,
    )
    again = (await client.get("/v1/me", headers=bearer(clerk_token(name="Meera Nair")))).json()
    assert again["id"] == me["id"]
    assert again["name"] == "Meera Nair"


async def test_bad_tokens_are_rejected(client: AsyncClient, clerk: None) -> None:
    for token in (
        clerk_token(iss="https://evil.example"),
        clerk_token(azp="https://evil.example"),
        clerk_token(exp=int(time.time()) - 10),
        clerk_token(sub=""),
    ):
        r = await client.get("/v1/me", headers=bearer(token))
        assert r.status_code == 401, token


async def test_otp_tokens_still_work(client: AsyncClient, clerk: None, login: Any) -> None:
    headers = await login()
    assert (await client.get("/v1/me", headers=headers)).status_code == 200


async def test_clerk_tokens_refused_when_not_configured(client: AsyncClient) -> None:
    r = await client.get("/v1/me", headers=bearer(clerk_token()))
    assert r.status_code == 401


async def test_clerk_user_links_to_existing_phone_account(
    client: AsyncClient, clerk: None, login: Any
) -> None:
    headers = await login("+919800000009", name="Old OTP user")
    old = (await client.get("/v1/me", headers=headers)).json()
    me = (await client.get("/v1/me", headers=bearer(clerk_token(phone="+919800000009")))).json()
    assert me["id"] == old["id"]
    # A second Clerk account with the same phone does not steal it.
    other = clerk_token(sub="user_other", phone="+919800000009", name="Someone else")
    r = await client.get("/v1/me", headers=bearer(other))
    assert r.status_code == 200
    assert r.json()["id"] != old["id"]
    assert r.json()["phone"] is None


async def test_agent_tokens_never_open_the_full_api(client: AsyncClient, clerk: None) -> None:
    """OAuth access tokens share Clerk's signing key but carry limited scopes (YAL-069)."""
    now = int(time.time())
    base = {"sub": "user_2abc", "iss": ISSUER, "iat": now, "nbf": now - 5, "exp": now + 60}

    def sign(typ: str, **extra: str) -> str:
        return jwt.encode(base | extra, KEY, algorithm="RS256", headers={"kid": "k", "typ": typ})

    assert (await client.get("/v1/me", headers=bearer(sign("JWT")))).status_code == 200
    for token in (
        sign("at+jwt"),
        sign("application/at+jwt"),
        sign("JWT", scope="yalla:read"),
        sign("JWT", client_id="agent"),
    ):
        r = await client.get("/v1/me", headers=bearer(token))
        assert (r.status_code, r.json()["code"]) == (401, "unauthorized")
