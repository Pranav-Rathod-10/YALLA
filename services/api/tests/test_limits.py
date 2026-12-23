"""Limits live in settings so they can be tuned without a code change (YAL-069)."""

import pytest
from httpx import AsyncClient

from app.core.config import get_settings
from tests.conftest import Login


async def test_radius_limit_comes_from_settings(
    client: AsyncClient, login: Login, monkeypatch: pytest.MonkeyPatch
) -> None:
    headers = await login()
    url = "/v1/trips?from_near=15.49,73.82&from_radius_km=12"
    assert (await client.get(url, headers=headers)).status_code == 200
    monkeypatch.setattr(get_settings(), "search_radius_max_km", 10.0)
    r = await client.get(url, headers=headers)
    assert r.status_code == 422
    assert "at most 10 km" in r.text
