from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient
from accounts.models import User, UserRole
from history.models import RecognitionHistory


class SignBridgeApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        call_command("seed_verified_isl")

    def test_health_and_languages_and_vocabulary(self):
        health = self.client.get(reverse("api-health"))
        self.assertEqual(health.status_code, status.HTTP_200_OK)
        self.assertTrue(health.data["databaseConnected"])

        langs = self.client.get(reverse("supported-languages"))
        self.assertEqual(langs.status_code, status.HTTP_200_OK)
        codes = {item["code"] for item in langs.data["languages"]}
        self.assertTrue({"en", "hi", "kn", "te", "ta", "ml", "mr", "bn", "gu", "pa"}.issubset(codes))

        vocab = self.client.get(reverse("vocabulary-list"), {"search": "Hello"})
        self.assertEqual(vocab.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(vocab.data["results"]), 1)

    def test_unconfigured_model_returns_honest_status(self):
        model_status = self.client.get(reverse("model-status"))
        self.assertEqual(model_status.status_code, status.HTTP_200_OK)
        self.assertFalse(model_status.data["configured"])
        self.assertIn("ISL Model Not Configured", model_status.data["message"])

        sequence = [[0.0] * 162 for _ in range(30)]
        pred = self.client.post(
            reverse("recognition-sequence"),
            {
                "sequence": sequence,
                "schemaVersion": "v1.0-isl",
                "architecture": "bilstm",
            },
            format="json",
        )
        self.assertEqual(pred.status_code, status.HTTP_200_OK)
        self.assertEqual(pred.data["status"], "model_not_configured")

    def test_invalid_sequence_shape_rejected(self):
        bad_pred = self.client.post(
            reverse("recognition-sequence"),
            {"sequence": [[0.0] * 10], "schemaVersion": "v1.0-isl"},
            format="json",
        )
        self.assertEqual(bad_pred.status_code, status.HTTP_400_BAD_REQUEST)

    def test_verified_isl_translation_mapping(self):
        res = self.client.post(
            reverse("translate-text"),
            {"text": "Hello", "target_language": "hi", "source_language": "en"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["translatedText"], "नमस्ते")

    def test_history_ownership_enforced(self):
        u1 = User.objects.create_user(
            username="owner1", email="o1@example.com", password="StrongPassword123!", role=UserRole.STUDENT
        )
        u2 = User.objects.create_user(
            username="other2", email="o2@example.com", password="StrongPassword123!", role=UserRole.STUDENT
        )
        item = RecognitionHistory.objects.create(
            user=u1, predicted_gloss="HELLO", english_meaning="Hello"
        )

        login_res = self.client.post(
            reverse("auth-login"),
            {"username": "other2", "password": "StrongPassword123!"},
            format="json",
        )
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}"
        )
        del_res = self.client.delete(
            reverse("recognition-history-delete", args=[item.id])
        )
        self.assertEqual(del_res.status_code, status.HTTP_403_FORBIDDEN)

    def test_audio_upload_rejects_invalid_extension(self):
        bad_file = SimpleUploadedFile("script.exe", b"binary", content_type="application/octet-stream")
        res = self.client.post(reverse("speech-transcribe"), {"audio": bad_file})
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
