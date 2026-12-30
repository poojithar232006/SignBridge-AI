from django.core.management import call_command
from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient
from accounts.models import User, UserRole
from vocabulary.models import ISLVocabulary


class VocabularyAndDatasetApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        call_command("seed_verified_isl")

    def test_vocabulary_list_filter_and_detail(self):
        categories_res = self.client.get(reverse("vocabulary-categories"))
        self.assertEqual(categories_res.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(categories_res.data), 1)

        filtered = self.client.get(
            reverse("vocabulary-list"), {"category": "Greetings", "search": "Thank"}
        )
        self.assertEqual(filtered.status_code, status.HTTP_200_OK)
        self.assertEqual(len(filtered.data["results"]), 1)
        self.assertEqual(filtered.data["results"][0]["islGloss"], "THANK YOU")

        first_entry = ISLVocabulary.objects.first()
        detail = self.client.get(reverse("vocabulary-detail", args=[first_entry.id]))
        self.assertEqual(detail.status_code, status.HTTP_200_OK)
        self.assertEqual(detail.data["signId"], first_entry.sign_id)

    def test_datasets_public_and_admin_permissions(self):
        public_ds = self.client.get(reverse("dataset-list"))
        self.assertEqual(public_ds.status_code, status.HTTP_200_OK)
        self.assertEqual(len(public_ds.data), 3)

        anon_admin_ds = self.client.get(reverse("admin-dataset-status"))
        self.assertEqual(anon_admin_ds.status_code, status.HTTP_401_UNAUTHORIZED)

        User.objects.create_user(
            username="ds_admin",
            email="ds_admin@example.com",
            password="StrongPassword123!",
            role=UserRole.ADMIN,
        )
        login_res = self.client.post(
            reverse("auth-login"),
            {"username": "ds_admin", "password": "StrongPassword123!"},
            format="json",
        )
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}"
        )
        admin_ds = self.client.get(reverse("admin-dataset-status"))
        self.assertEqual(admin_ds.status_code, status.HTTP_200_OK)
        self.assertEqual(len(admin_ds.data), 3)
