from django.core.management.base import BaseCommand
from vocabulary.models import DatasetMetadata, ISLVocabulary, SignCategory


class Command(BaseCommand):
    help = "Seeds verified Indian Sign Language dataset metadata and documented INCLUDE vocabulary entries."

    def handle(self, *args, **options):
        datasets = [
            {
                "slug": "include-ai4bharat",
                "name": "INCLUDE — Indian Sign Language Dataset",
                "source_url": "https://zenodo.org/record/4010759",
                "reference_url": "https://github.com/AI4Bharat/INCLUDE",
                "access_type": "open_research",
                "documented_sign_count": 263,
                "documented_video_count": 4287,
                "documented_signer_count": 7,
                "status": "awaiting_local_download",
                "notes": "Open research ISL word dataset from AI4Bharat across 15 categories.",
            },
            {
                "slug": "fdmse-isl",
                "name": "FDMSE-ISL Dataset",
                "source_url": "https://cs.rkmvu.ac.in/~isl/dataset.html",
                "reference_url": "https://cs.rkmvu.ac.in/~isl/dataset.html",
                "access_type": "restricted_research_request",
                "documented_sign_count": 2002,
                "documented_video_count": 40033,
                "documented_signer_count": 20,
                "status": "restricted_access_required",
                "notes": "2,002 signs across 57 categories by 20 deaf native signers. Subject to formal research access approval.",
            },
            {
                "slug": "isl-fingerspelling",
                "name": "Continuous ISL Fingerspelling Dataset",
                "source_url": "https://huggingface.co/datasets/kirandevraj/ISL-Fingerspelling",
                "reference_url": "https://kirandevraj.github.io/ISL-Fingerspelling/",
                "access_type": "open_research",
                "documented_sign_count": 26,
                "documented_video_count": None,
                "documented_signer_count": None,
                "status": "awaiting_local_download",
                "notes": "Continuous ISL fingerspelling research dataset (letters only, distinct from word/sentence ISL).",
            },
        ]

        dataset_map = {}
        for item in datasets:
            obj, _ = DatasetMetadata.objects.update_or_create(
                slug=item["slug"], defaults=item
            )
            dataset_map[item["slug"]] = obj

        include_ds = dataset_map["include-ai4bharat"]

        entries = [
            ("ISL-INC-001", "HELLO", "Hello", "Greetings", {"en": "Hello", "hi": "नमस्ते", "kn": "ನಮಸ್ಕಾರ", "te": "నమస్కారం", "ta": "வணக்கம்", "ml": "നമസ്കാരം", "mr": "नमस्कार", "bn": "নমস্কার", "gu": "નમસ્તે", "pa": "ਸਤ ਸ੍ਰੀ ਅਕਾਲ"}),
            ("ISL-INC-002", "THANK YOU", "Thank you", "Greetings", {"en": "Thank you", "hi": "धन्यवाद", "kn": "ಧನ್ಯವಾದಗಳು", "te": "ధన్యవాదాలు", "ta": "நன்றி", "ml": "നന്ദി", "mr": "धन्यवाद", "bn": "ধন্যবাদ", "gu": "આભાર", "pa": "ਧੰਨਵਾਦ"}),
            ("ISL-INC-003", "GOOD MORNING", "Good morning", "Greetings", {"en": "Good morning", "hi": "सुप्रभात", "kn": "ಶುಭೋದಯ", "te": "శುభోదయం", "ta": "காலை வணக்கம்", "ml": "സുപ്രഭാതം", "mr": "सुप्रभात", "bn": "সুপ্রভাত", "gu": "શુભ સવાર", "pa": "ਸ਼ੁਭ ਸਵੇਰ"}),
            ("ISL-INC-004", "HELP", "Help", "Society & Daily Life", {"en": "Help", "hi": "मदद", "kn": "ಸಹಾಯ", "te": "సహాయం", "ta": "உதவி", "ml": "സഹായം", "mr": "मदत", "bn": "সাহায্য", "gu": "મદદ", "pa": "ਮਦਦ"}),
            ("ISL-INC-005", "WATER", "Water", "Food & Drink", {"en": "Water", "hi": "पानी", "kn": "ನೀರು", "te": "నీరు", "ta": "தண்ணீர்", "ml": "വെള്ളം", "mr": "पाणी", "bn": "জল", "gu": "પાણી", "pa": "ਪਾਣੀ"}),
            ("ISL-INC-006", "DOCTOR", "Doctor", "Jobs & Medical", {"en": "Doctor", "hi": "डॉक्टर", "kn": "ವೈದ್ಯರು", "te": "వైద్యుడు", "ta": "மருத்துவர்", "ml": "ഡോക്ടർ", "mr": "डॉक्टर", "bn": "ডাক্তার", "gu": "ડૉક્ટર", "pa": "ਡਾਕਟਰ"}),
            ("ISL-INC-007", "FAMILY", "Family", "People", {"en": "Family", "hi": "परिवार", "kn": "ಕುಟುಂಬ", "te": "కుటుంబం", "ta": "குடும்பம்", "ml": "കുടുംബം", "mr": "कुटुंब", "bn": "পরিবার", "gu": "પરિવાર", "pa": "ਪਰਿਵਾਰ"}),
            ("ISL-INC-008", "FRIEND", "Friend", "People", {"en": "Friend", "hi": "दोस्त", "kn": "ಸ್ನೇಹಿತ", "te": "స్నేహితుడు", "ta": "நண்பர்", "ml": "സുഹൃത്ത്", "mr": "मित्र", "bn": "বন্ধু", "gu": "મિત્ર", "pa": "ਦੋਸਤ"}),
            ("ISL-INC-009", "PLEASE", "Please", "Greetings", {"en": "Please", "hi": "कृपया", "kn": "ದಯವಿಟ್ಟು", "te": "దయచేసి", "ta": "தயவுசெய்து", "ml": "ദയവായി", "mr": "कृपया", "bn": "অনুগ্রহ করে", "gu": "કૃપા કરીને", "pa": "ਕਿਰਪਾ ਕਰਕੇ"}),
            ("ISL-INC-010", "SCHOOL", "School", "Places", {"en": "School", "hi": "विद्यालय", "kn": "ಶಾಲೆ", "te": "పాఠశాల", "ta": "பள்ளி", "ml": "സ്കൂൾ", "mr": "शाळा", "bn": "বিদ্যালয়", "gu": "શાળા", "pa": "ਸਕੂਲ"}),
            ("ISL-INC-011", "HOME", "Home", "Places", {"en": "Home", "hi": "घर", "kn": "ಮನೆ", "te": "ఇల్లు", "ta": "வீடு", "ml": "വീട്", "mr": "घर", "bn": "বাড়ি", "gu": "ઘર", "pa": "ਘਰ"}),
            ("ISL-INC-012", "FOOD", "Food", "Food & Drink", {"en": "Food", "hi": "खाना", "kn": "ಆಹಾರ", "te": "ఆహారం", "ta": "உணவு", "ml": "ഭക്ഷണം", "mr": "अन्न", "bn": "খাবার", "gu": "ખોરાક", "pa": "ਭੋਜਨ"}),
        ]

        for sign_id, gloss, meaning, cat_name, mappings in entries:
            cat, _ = SignCategory.objects.get_or_create(name=cat_name)
            ISLVocabulary.objects.update_or_create(
                sign_id=sign_id,
                defaults={
                    "isl_gloss": gloss,
                    "english_meaning": meaning,
                    "category": cat,
                    "language_mappings": mappings,
                    "verified_video_path": None,
                    "image_path": None,
                    "annotation_source": "AI4Bharat INCLUDE (Zenodo 4010759)",
                    "verification_status": "verified_metadata",
                    "dataset": include_ds,
                },
            )

        self.stdout.write(
            self.style.SUCCESS(
                "Successfully seeded 3 ISL dataset metadata records and 12 verified INCLUDE vocabulary entries."
            )
        )
