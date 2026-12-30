from django.urls import path
from .views import (
    AdminDatasetStatusView,
    DatasetListView,
    VocabularyCategoriesView,
    VocabularyDetailView,
    VocabularyListView,
)

urlpatterns = [
    path("vocabulary/", VocabularyListView.as_view(), name="vocabulary-list"),
    path(
        "vocabulary/categories/",
        VocabularyCategoriesView.as_view(),
        name="vocabulary-categories",
    ),
    path(
        "vocabulary/<int:pk>/",
        VocabularyDetailView.as_view(),
        name="vocabulary-detail",
    ),
    path("datasets/", DatasetListView.as_view(), name="dataset-list"),
    path(
        "admin/dataset-status/",
        AdminDatasetStatusView.as_view(),
        name="admin-dataset-status",
    ),
]
