from django.db.models import Q
from rest_framework import generics, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from accounts.permissions import IsAdminRole
from .models import DatasetMetadata, ISLVocabulary, SignCategory
from .serializers import (
    DatasetMetadataSerializer,
    ISLVocabularySerializer,
    SignCategorySerializer,
)


class VocabularyListView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = ISLVocabularySerializer

    def get_queryset(self):
        queryset = ISLVocabulary.objects.select_related("category", "dataset").all()
        search = (self.request.query_params.get("search") or "").strip()
        category = (self.request.query_params.get("category") or "").strip()

        if category and category.lower() != "all":
            queryset = queryset.filter(category__name__iexact=category)
        if search:
            queryset = queryset.filter(
                Q(isl_gloss__icontains=search)
                | Q(english_meaning__icontains=search)
                | Q(sign_id__icontains=search)
            )
        return queryset


class VocabularyDetailView(generics.RetrieveAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = ISLVocabularySerializer
    queryset = ISLVocabulary.objects.select_related("category", "dataset").all()


class VocabularyCategoriesView(generics.ListAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = SignCategorySerializer
    queryset = SignCategory.objects.all()
    pagination_class = None


class DatasetListView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        datasets = DatasetMetadata.objects.all()
        return Response(DatasetMetadataSerializer(datasets, many=True).data)


class AdminDatasetStatusView(APIView):
    permission_classes = [IsAdminRole]

    def get(self, request):
        datasets = DatasetMetadata.objects.all()
        return Response(DatasetMetadataSerializer(datasets, many=True).data)
