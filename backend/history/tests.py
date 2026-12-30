from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient
from accounts.models import User, UserRole
from history.models import RecognitionHistory


class HistoryFeedbackAndProgressTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.student = User.objects.create_user(
            username="hist_student",
            email="hist@example.com",
            password="StrongPassword123!",
            role=UserRole.STUDENT,
        )
        self.admin = User.objects.create_user(
            username="hist_admin",
            email="hist_admin@example.com",
            password="StrongPassword123!",
            role=UserRole.ADMIN,
        )

    def _auth_as(self, username: str):
        res = self.client.post(
            reverse("auth-login"),
            {"username": username, "password": "StrongPassword123!"},
            format="json",
        )
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {res.data['access']}")

    def test_recognition_history_requires_auth_and_scopes_to_user(self):
        unauth = self.client.get(reverse("recognition-history-list"))
        self.assertEqual(unauth.status_code, status.HTTP_401_UNAUTHORIZED)

        RecognitionHistory.objects.create(
            user=self.student, predicted_gloss="HELLO", english_meaning="Hello", target_language="hi"
        )
        RecognitionHistory.objects.create(
            user=self.admin, predicted_gloss="WATER", english_meaning="Water", target_language="en"
        )

        self._auth_as("hist_student")
        res = self.client.get(reverse("recognition-history-list"))
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data["results"]), 1)
        self.assertEqual(res.data["results"][0]["predictedGloss"], "HELLO")

    def test_feedback_validation_and_admin_listing(self):
        self._auth_as("hist_student")
        bad_rating = self.client.post(
            reverse("feedback-create"),
            {"rating": 9, "comment": "Out of range"},
            format="json",
        )
        self.assertEqual(bad_rating.status_code, status.HTTP_400_BAD_REQUEST)

        good_fb = self.client.post(
            reverse("feedback-create"),
            {"rating": 5, "comment": "Helpful ISL translation", "predictedGloss": "HELLO"},
            format="json",
        )
        self.assertEqual(good_fb.status_code, status.HTTP_201_CREATED)

        student_admin_list = self.client.get(reverse("admin-feedback-list"))
        self.assertEqual(student_admin_list.status_code, status.HTTP_403_FORBIDDEN)

        self._auth_as("hist_admin")
        admin_list = self.client.get(reverse("admin-feedback-list"))
        self.assertEqual(admin_list.status_code, status.HTTP_200_OK)
        self.assertEqual(len(admin_list.data["results"]), 1)

    def test_learning_progress_increments_on_practice(self):
        self._auth_as("hist_student")
        first = self.client.post(
            reverse("learning-progress-list"), {"sign_id": "ISL-INC-001"}, format="json"
        )
        self.assertEqual(first.status_code, status.HTTP_201_CREATED)
        self.assertEqual(first.data["practice_count"], 1)

        second = self.client.post(
            reverse("learning-progress-list"), {"sign_id": "ISL-INC-001"}, format="json"
        )
        self.assertEqual(second.status_code, status.HTTP_201_CREATED)
        self.assertEqual(second.data["practice_count"], 2)
