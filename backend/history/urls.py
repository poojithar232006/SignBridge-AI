from django.urls import path
from .views import (
    AdminFeedbackListView,
    LearningProgressListCreateView,
    RecognitionHistoryDetailView,
    RecognitionHistoryListView,
    UserFeedbackCreateView,
)

urlpatterns = [
    path(
        "recognition/history/",
        RecognitionHistoryListView.as_view(),
        name="recognition-history-list",
    ),
    path(
        "recognition/history/<int:pk>/",
        RecognitionHistoryDetailView.as_view(),
        name="recognition-history-delete",
    ),
    path("feedback/", UserFeedbackCreateView.as_view(), name="feedback-create"),
    path(
        "learning-progress/",
        LearningProgressListCreateView.as_view(),
        name="learning-progress-list",
    ),
    path(
        "admin/feedback/",
        AdminFeedbackListView.as_view(),
        name="admin-feedback-list",
    ),
]
