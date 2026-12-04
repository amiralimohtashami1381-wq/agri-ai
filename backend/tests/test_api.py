import io
from PIL import Image
from fastapi.testclient import TestClient

from app.main import app


def test_health_and_catalog():
    with TestClient(app) as client:
        res = client.get("/api/health")
        assert res.status_code == 200
        assert res.json()["status"] == "ok"

        cat = client.get("/api/plants/catalog")
        assert cat.status_code == 200
        plants = cat.json()
        assert len(plants) == 25

        search = client.get("/api/plants/catalog", params={"q": "سانسوریا"})
        assert search.status_code == 200
        assert len(search.json()) == 1
        assert search.json()[0]["persian_name"] == "سانسوریا"


def test_diagnose_rag_fallback_and_feedback():
    with TestClient(app) as client:
        res = client.post(
            "/api/diagnose",
            data={
                "plant_hint": "پتوس",
                "symptoms_text": "زرد شدن برگ‌های پایینی و آبیاری زیاد",
                "city": "تهران",
            },
        )
        assert res.status_code == 200
        body = res.json()
        assert body["result"]["plant_name"] == "پتوس"
        assert 0 <= body["result"]["confidence_percent"] <= 100
        assert len(body["result"]["immediate_actions"]) >= 1
        assert len(body["result"]["follow_up_questions"]) <= 3

        fb = client.post(f"/api/diagnose/{body['record_id']}/feedback", json={"helpful": True})
        assert fb.status_code == 200
        assert fb.json()["helpful"] is True


def test_my_plants_and_watering_reminder():
    with TestClient(app) as client:
        created = client.post(
            "/api/plants/my",
            json={
                "species_id": 1,
                "nickname": "سانسوریای پذیرایی",
                "pot_material": "سفالی",
                "light_direction": "شرقی",
            },
        )
        assert created.status_code == 200
        pot = created.json()
        assert pot["nickname"] == "سانسوریای پذیرایی"
        assert len(pot["reminders"]) == 1
        assert pot["reminders"][0]["task_type"] == "آبیاری"

        watered = client.post(f"/api/plants/my/{pot['id']}/water")
        assert watered.status_code == 200
        assert watered.json()["last_watered_at"] is not None

        diag = client.post(
            "/api/diagnose",
            data={
                "plant_hint": "سانسوریا",
                "symptoms_text": "نرم شدن طوقه",
                "user_plant_id": str(pot["id"]),
            },
        )
        assert diag.status_code == 200

        hist = client.get(f"/api/plants/my/{pot['id']}/diagnoses")
        assert hist.status_code == 200
        assert len(hist.json()) == 1

        deleted = client.delete(f"/api/plants/my/{pot['id']}")
        assert deleted.status_code == 200
        assert deleted.json()["status"] == "deleted"


def test_google_auth_and_github_kb(monkeypatch):
    from app.config import get_settings
    from app.routers import auth as auth_router

    monkeypatch.setattr(get_settings(), "google_client_id", "test-client-id.apps.googleusercontent.com")
    monkeypatch.setattr(
        auth_router.id_token,
        "verify_oauth2_token",
        lambda token, req, aud: {
            "email": "user@gmail.com",
            "email_verified": True,
            "name": "کاربر گوگل",
            "sub": "google-sub-123",
            "picture": "https://example.com/avatar.png",
        }
        if token == "valid-google-jwt"
        else (_ for _ in ()).throw(ValueError("Invalid token")),
    )

    with TestClient(app) as client:
        bad_login = client.post("/api/auth/google", json={"id_token": "bad-token"})
        assert bad_login.status_code == 401

        login = client.post("/api/auth/google", json={"id_token": "valid-google-jwt"})
        assert login.status_code == 200
        assert login.json()["email"] == "user@gmail.com"
        assert login.json()["full_name"] == "کاربر گوگل"

        kb = client.get("/api/plants/github-kb")
        assert kb.status_code == 200
        assert len(kb.json()["data"]["plants"]) == 25


def test_local_visual_processing_center_image_upload():
    buf = io.BytesIO()
    # Create a yellow/chlorotic leaf test image (R=220, G=200, B=40)
    Image.new("RGB", (64, 64), color=(220, 200, 40)).save(buf, format="PNG")
    buf.seek(0)

    with TestClient(app) as client:
        res = client.post(
            "/api/diagnose",
            files={"image": ("leaf.png", buf, "image/png")},
            data={"plant_hint": "پتوس"},
        )
        assert res.status_code == 200
        body = res.json()
        assert body["mode"] == "local_processing_center"
        assert "زردی برگ" in body["result"]["probable_cause"]


def test_question_intent_propagation():
    with TestClient(app) as client:
        res = client.post(
            "/api/diagnose",
            data={"symptoms_text": "چطور سانسوریا را تکثیر کنم؟"},
        )
        assert res.status_code == 200
        body = res.json()
        assert body["result"]["plant_name"] == "سانسوریا"
        assert "تکثیر" in body["result"]["primary_diagnosis"]
        assert body["result"]["confidence_percent"] >= 90


def test_unknown_question_apology_and_disease_photo_request():
    with TestClient(app) as client:
        unknown = client.post(
            "/api/diagnose",
            data={"symptoms_text": "قیمت ارز دیجیتال چقدر است؟"},
        )
        assert unknown.status_code == 200
        u_res = unknown.json()["result"]
        assert u_res["confidence_percent"] == 0
        assert "پوزش" in u_res["probable_cause"]
        assert "آپدیت" in u_res["probable_cause"]

        disease_no_img = client.post(
            "/api/diagnose",
            data={"symptoms_text": "برگ پتوس من لکه قهوه‌ای دارد"},
        )
        assert disease_no_img.status_code == 200
        d_res = disease_no_img.json()["result"]
        assert any("عکس" in q for q in d_res["follow_up_questions"])


def test_conversational_chat_greeting():
    with TestClient(app) as client:
        res = client.post("/api/diagnose", data={"symptoms_text": "سلام خوبی؟"})
        assert res.status_code == 200
        body = res.json()["result"]
        assert body["is_conversational"] is True
        assert "سلام" in body["conversational_reply"]
