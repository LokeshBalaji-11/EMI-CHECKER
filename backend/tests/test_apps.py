import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.services.apps import AppsService
from app.core.errors import AppError

client = TestClient(app)

def test_apps_search():
    response = client.get("/v1/apps/search?q=freecharge")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 1
    assert data[0]["app"] == "Freecharge"
    assert data[0]["role"] == "non_bank_ppi"
    assert data[0]["ombudsman_covered"] is True

def test_apps_search_all():
    response = client.get("/v1/apps/search")
    assert response.status_code == 200
    data = response.json()
    assert len(data) >= 3

def test_app_ladder_known():
    response = client.get("/v1/apps/paytm/ladder")
    assert response.status_code == 200
    data = response.json()
    assert data["app"] == "Paytm"
    assert data["role"] == "bank_issued"
    assert len(data["ladder"]) >= 1

def test_app_ladder_unknown():
    response = client.get("/v1/apps/fampay/ladder")
    assert response.status_code == 200
    data = response.json()
    assert data["app"] == "FamPay"
    assert data["role"] == "unknown"
    assert data["ombudsman_covered"] is False
    assert any(item["needs_manual_copy"] for item in data["ladder"])

def test_app_ladder_arbitrary_unknown():
    response = client.get("/v1/apps/brand_new_app_xyz/ladder")
    assert response.status_code == 200
    data = response.json()
    assert data["role"] == "unknown"
    assert "Verify in App Terms" in data["legal_entity"]

def test_loader_rejects_aggregator_domain(monkeypatch):
    # Test that third-party aggregator domains like gmail.com in emails are rejected by the loader
    bad_data = [
        {
            "app": "BadApp",
            "legal_entity": "Bad Entity",
            "role": "non_bank_ppi",
            "issuing_bank": "Some Bank",
            "ladder": [
                {
                    "level": "L1",
                    "label": "Support",
                    "channel": "Email",
                    "value": "support@gmail.com",
                    "source_url": "https://example.com",
                    "last_verified": "2026-12-06"
                }
            ]
        }
    ]
    monkeypatch.setattr(AppsService, "_apps_cache", [])
    import json
    from pathlib import Path
    
    # We can test AppsService.load_apps with temporary file or monkeypatching Path.open
    # Let's test via direct validation or service call
    from unittest.mock import mock_open, patch
    with patch("builtins.open", mock_open(read_data=json.dumps(bad_data))):
        with patch.object(Path, "exists", return_value=True):
            with pytest.raises(AppError) as exc_info:
                AppsService.load_apps()
            assert exc_info.value.code == "INVALID_ENTITY_DOMAIN"
