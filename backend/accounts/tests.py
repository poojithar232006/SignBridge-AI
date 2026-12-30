from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient
from accounts.models import User, UserRole


class AccountsAuthTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_register_login_refresh_profile_and_logout(self):
        register_res = self.client.post(
            reverse("auth-register"),
            {
                "username": "student1",
                "email": "student1@example.com",
                "password": "StrongPassword123!",
                "role": UserRole.STUDENT,
                "fullName": "Test Student",
            },
            format="json",
        )
        self.assertEqual(register_res.status_code, status.HTTP_201_CREATED)
        self.assertIn("access", register_res.data)
        self.assertIn("refresh", register_res.data)
        self.assertEqual(register_res.data["user"]["role"], UserRole.STUDENT)

        login_res = self.client.post(
            reverse("auth-login"),
            {"username": "student1", "password": "StrongPassword123!"},
            format="json",
        )
        self.assertEqual(login_res.status_code, status.HTTP_200_OK)
        access = login_res.data["access"]
        refresh = login_res.data["refresh"]

        refresh_res = self.client.post(
            reverse("auth-refresh"), {"refresh": refresh}, format="json"
        )
        self.assertEqual(refresh_res.status_code, status.HTTP_200_OK)
        self.assertIn("access", refresh_res.data)
        rotated_refresh = refresh_res.data.get("refresh", refresh)

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        profile_res = self.client.get(reverse("auth-profile"))
        self.assertEqual(profile_res.status_code, status.HTTP_200_OK)
        self.assertEqual(profile_res.data["role"], UserRole.STUDENT)

        patch_res = self.client.patch(
            reverse("auth-profile"),
            {"fullName": "Updated Student Name", "role": UserRole.ADMIN},
            format="json",
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_res.data["fullName"], "Updated Student Name")
        self.assertEqual(patch_res.data["role"], UserRole.STUDENT)

        logout_res = self.client.post(
            reverse("auth-logout"), {"refresh": rotated_refresh}, format="json"
        )
        self.assertEqual(logout_res.status_code, status.HTTP_204_NO_CONTENT)

    def test_public_registration_cannot_self_assign_admin_role(self):
        res = self.client.post(
            reverse("auth-register"),
            {
                "username": "attacker1",
                "email": "attacker1@example.com",
                "password": "StrongPassword123!",
                "role": UserRole.ADMIN,
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(User.objects.filter(username="attacker1").exists())

    def test_admin_endpoint_rejects_student_role(self):
        User.objects.create_user(
            username="regular_user",
            email="user@example.com",
            password="StrongPassword123!",
            role=UserRole.STUDENT,
        )
        login_res = self.client.post(
            reverse("auth-login"),
            {"username": "regular_user", "password": "StrongPassword123!"},
            format="json",
        )
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}"
        )
        admin_res = self.client.get(reverse("admin-model-report"))
        self.assertEqual(admin_res.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_endpoint_allows_admin_role(self):
        User.objects.create_user(
            username="admin_user",
            email="admin@example.com",
            password="StrongPassword123!",
            role=UserRole.ADMIN,
        )
        login_res = self.client.post(
            reverse("auth-login"),
            {"username": "admin_user", "password": "StrongPassword123!"},
            format="json",
        )
        self.client.credentials(
            HTTP_AUTHORIZATION=f"Bearer {login_res.data['access']}"
        )
        admin_res = self.client.get(reverse("admin-model-report"))
        self.assertEqual(admin_res.status_code, status.HTTP_200_OK)
        self.assertIn("models", admin_res.data)
