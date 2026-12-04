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


def test_google_auth_and_github_kb():
    with TestClient(app) as client:
        login = client.post(
            "/api/auth/google",
            json={
                "email": "user@gmail.com",
                "full_name": "کاربر تست",
            },
        )
        assert login.status_code == 200
        assert login.json()["email"] == "user@gmail.com"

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
