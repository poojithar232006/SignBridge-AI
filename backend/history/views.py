from rest_framework import generics, permissions
from accounts.permissions import IsAdminRole, IsOwnerOrAdmin
from .models import LearningProgress, RecognitionHistory, UserFeedback
from .serializers import (
    LearningProgressSerializer,
    RecognitionHistorySerializer,
    UserFeedbackSerializer,
)


class RecognitionHistoryListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = RecognitionHistorySerializer

    def get_queryset(self):
        queryset = RecognitionHistory.objects.filter(user=self.request.user)
        lang = (self.request.query_params.get("language") or "").strip().lower()
        if lang:
            queryset = queryset.filter(target_language=lang)
        return queryset


class RecognitionHistoryDetailView(generics.DestroyAPIView):
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]
    serializer_class = RecognitionHistorySerializer
    queryset = RecognitionHistory.objects.all()


class UserFeedbackCreateView(generics.CreateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserFeedbackSerializer

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class AdminFeedbackListView(generics.ListAPIView):
    permission_classes = [IsAdminRole]
    serializer_class = UserFeedbackSerializer
    queryset = UserFeedback.objects.select_related("user").all()


class LearningProgressListCreateView(generics.ListCreateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = LearningProgressSerializer

    def get_queryset(self):
        return LearningProgress.objects.filter(user=self.request.user).order_by(
            "-last_practiced_at"
        )

    def perform_create(self, serializer):
        sign_id = serializer.validated_data["sign_id"]
        obj, created = LearningProgress.objects.get_or_create(
            user=self.request.user,
            sign_id=sign_id,
            defaults={"practice_count": 1},
        )
        if not created:
            obj.practice_count += 1
            obj.save(update_fields=["practice_count", "last_practiced_at"])
        serializer.instance = obj
