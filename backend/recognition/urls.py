from django.urls import path
from .views import (
    AdminModelReportView,
    HealthView,
    ModelStatusView,
    PredictSequenceView,
)

urlpatterns = [
    path("health/", HealthView.as_view(), name="api-health"),
    path("model/status/", ModelStatusView.as_view(), name="model-status"),
    path(
        "recognition/predict/",
        PredictSequenceView.as_view(),
        name="recognition-predict",
    ),
    path(
        "recognition/sequence/",
        PredictSequenceView.as_view(),
        name="recognition-sequence",
    ),
    path(
        "admin/model-report/",
        AdminModelReportView.as_view(),
        name="admin-model-report",
    ),
]
