import type { DatasetMetadataInfo, ISLVocabularyEntry } from '../types';

/**
 * Documented Indian Sign Language (ISL) dataset references.
 * Never claims restricted datasets are downloaded or substitutes ASL as ISL.
 */
export const DOCUMENTED_ISL_DATASETS: DatasetMetadataInfo[] = [
  {
    id: 'include-ai4bharat',
    name: 'INCLUDE — Indian Sign Language Dataset',
    sourceUrl: 'https://zenodo.org/record/4010759',
    referenceUrl: 'https://github.com/AI4Bharat/INCLUDE',
    accessType: 'open_research',
    documentedSignCount: 263,
    documentedVideoCount: 4287,
    documentedSignerCount: 7,
    status: 'awaiting_local_download',
    notes:
      'Open research dataset from AI4Bharat covering 263 ISL word signs across 15 categories with MediaPipe keypoint baselines.',
  },
  {
    id: 'fdmse-isl',
    name: 'FDMSE-ISL Dataset',
    sourceUrl: 'https://cs.rkmvu.ac.in/~isl/dataset.html',
    referenceUrl: 'https://cs.rkmvu.ac.in/~isl/dataset.html',
    accessType: 'restricted_research_request',
    documentedSignCount: 2002,
    documentedVideoCount: 40033,
    documentedSignerCount: 20,
    status: 'restricted_access_required',
    notes:
      '40,033 isolated sign videos across 2,002 ISL signs by 20 deaf native signers in 57 categories. Requires formal research access approval.',
  },
  {
    id: 'isl-fingerspelling',
    name: 'Continuous ISL Fingerspelling Dataset',
    sourceUrl: 'https://huggingface.co/datasets/kirandevraj/ISL-Fingerspelling',
    referenceUrl: 'https://kirandevraj.github.io/ISL-Fingerspelling/',
    accessType: 'open_research',
    documentedSignCount: 26,
    documentedVideoCount: null,
    documentedSignerCount: null,
    status: 'awaiting_local_download',
    notes:
      'Supports continuous ISL fingerspelling recognition research (letters, distinct from complete ISL word or sentence recognition).',
  },
];

/**
 * Verified ISL word-level metadata derived strictly from documented INCLUDE
 * sign labels. No synthetic gestures or ASL videos are substituted.
 * When local dataset video files are mounted in Django MEDIA_ROOT, `verifiedVideoPath`
 * resolves to the authentic dataset clip.
 */
export const VERIFIED_ISL_VOCABULARY: ISLVocabularyEntry[] = [
  {
    id: 1,
    signId: 'ISL-INC-001',
    islGloss: 'HELLO',
    englishMeaning: 'Hello',
    category: 'Greetings',
    languageMappings: {
      en: 'Hello',
      hi: 'नमस्ते',
      kn: 'ನಮಸ್ಕಾರ',
      te: 'నమస్కారం',
      ta: 'வணக்கம்',
      ml: 'നമസ്കാരം',
      mr: 'नमस्कार',
      bn: 'নমস্কার',
      gu: 'નમસ્તે',
      pa: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ',
    },
    verifiedVideoPath: null,
    imagePath: null,
    annotationSource: 'AI4Bharat INCLUDE (Zenodo 4010759)',
    verificationStatus: 'verified_metadata',
    datasetName: 'INCLUDE',
  },
  {
    id: 2,
    signId: 'ISL-INC-002',
    islGloss: 'THANK YOU',
    englishMeaning: 'Thank you',
    category: 'Greetings',
    languageMappings: {
      en: 'Thank you',
      hi: 'धन्यवाद',
      kn: 'ಧನ್ಯವಾದಗಳು',
      te: 'ధన్యవాదాలు',
      ta: 'நன்றி',
      ml: 'നന്ദി',
      mr: 'धन्यवाद',
      bn: 'ধন্যবাদ',
      gu: 'આભાર',
      pa: 'ਧੰਨਵਾਦ',
    },
    verifiedVideoPath: null,
    imagePath: null,
    annotationSource: 'AI4Bharat INCLUDE (Zenodo 4010759)',
    verificationStatus: 'verified_metadata',
    datasetName: 'INCLUDE',
  },
  {
    id: 3,
    signId: 'ISL-INC-003',
    islGloss: 'GOOD MORNING',
    englishMeaning: 'Good morning',
    category: 'Greetings',
    languageMappings: {
      en: 'Good morning',
      hi: 'सुप्रभात',
      kn: 'ಶುಭೋದಯ',
      te: 'శుభోదయం',
      ta: 'காலை வணக்கம்',
      ml: 'സുപ്രഭാതം',
      mr: 'सुप्रभात',
      bn: 'সুপ্রভাত',
      gu: 'શુભ સવાર',
      pa: 'ਸ਼ੁਭ ਸਵੇਰ',
    },
    verifiedVideoPath: null,
    imagePath: null,
    annotationSource: 'AI4Bharat INCLUDE (Zenodo 4010759)',
    verificationStatus: 'verified_metadata',
    datasetName: 'INCLUDE',
  },
  {
    id: 4,
    signId: 'ISL-INC-004',
    islGloss: 'HELP',
    englishMeaning: 'Help',
    category: 'Society & Daily Life',
    languageMappings: {
      en: 'Help',
      hi: 'मदद',
      kn: 'ಸಹಾಯ',
      te: 'సహాయం',
      ta: 'உதவி',
      ml: 'സഹായം',
      mr: 'मदत',
      bn: 'সাহায্য',
      gu: 'મદદ',
      pa: 'ਮਦਦ',
    },
    verifiedVideoPath: null,
    imagePath: null,
    annotationSource: 'AI4Bharat INCLUDE (Zenodo 4010759)',
    verificationStatus: 'verified_metadata',
    datasetName: 'INCLUDE',
  },
  {
    id: 5,
    signId: 'ISL-INC-005',
    islGloss: 'WATER',
    englishMeaning: 'Water',
    category: 'Food & Drink',
    languageMappings: {
      en: 'Water',
      hi: 'पानी',
      kn: 'ನೀರು',
      te: 'నీరు',
      ta: 'தண்ணீர்',
      ml: 'വെള്ളം',
      mr: 'पाणी',
      bn: 'জল',
      gu: 'પાણી',
      pa: 'ਪਾਣੀ',
    },
    verifiedVideoPath: null,
    imagePath: null,
    annotationSource: 'AI4Bharat INCLUDE (Zenodo 4010759)',
    verificationStatus: 'verified_metadata',
    datasetName: 'INCLUDE',
  },
  {
    id: 6,
    signId: 'ISL-INC-006',
    islGloss: 'DOCTOR',
    englishMeaning: 'Doctor',
    category: 'Jobs & Medical',
    languageMappings: {
      en: 'Doctor',
      hi: 'डॉक्टर',
      kn: 'ವೈದ್ಯರು',
      te: 'వైద్యుడు',
      ta: 'மருத்துவர்',
      ml: 'ഡോക്ടർ',
      mr: 'डॉक्टर',
      bn: 'ডাক্তার',
      gu: 'ડૉક્ટર',
      pa: 'ਡਾਕਟਰ',
    },
    verifiedVideoPath: null,
    imagePath: null,
    annotationSource: 'AI4Bharat INCLUDE (Zenodo 4010759)',
    verificationStatus: 'verified_metadata',
    datasetName: 'INCLUDE',
  },
  {
    id: 7,
    signId: 'ISL-INC-007',
    islGloss: 'FAMILY',
    englishMeaning: 'Family',
    category: 'People',
    languageMappings: {
      en: 'Family',
      hi: 'परिवार',
      kn: 'ಕುಟುಂಬ',
      te: 'కుటుంబం',
      ta: 'குடும்பம்',
      ml: 'കുടുംബം',
      mr: 'कुटुंब',
      bn: 'পরিবার',
      gu: 'પરિવાર',
      pa: 'ਪਰਿਵਾਰ',
    },
    verifiedVideoPath: null,
    imagePath: null,
    annotationSource: 'AI4Bharat INCLUDE (Zenodo 4010759)',
    verificationStatus: 'verified_metadata',
    datasetName: 'INCLUDE',
  },
  {
    id: 8,
    signId: 'ISL-INC-008',
    islGloss: 'FRIEND',
    englishMeaning: 'Friend',
    category: 'People',
    languageMappings: {
      en: 'Friend',
      hi: 'दोस्त',
      kn: 'ಸ್ನೇಹಿತ',
      te: 'స్నేహితుడు',
      ta: 'நண்பர்',
      ml: 'സുഹൃത്ത്',
      mr: 'मित्र',
      bn: 'বন্ধু',
      gu: 'મિત્ર',
      pa: 'ਦੋਸਤ',
    },
    verifiedVideoPath: null,
    imagePath: null,
    annotationSource: 'AI4Bharat INCLUDE (Zenodo 4010759)',
    verificationStatus: 'verified_metadata',
    datasetName: 'INCLUDE',
  },
  {
    id: 9,
    signId: 'ISL-INC-009',
    islGloss: 'PLEASE',
    englishMeaning: 'Please',
    category: 'Greetings',
    languageMappings: {
      en: 'Please',
      hi: 'कृपया',
      kn: 'ದಯವಿಟ್ಟು',
      te: 'దయచేసి',
      ta: 'தயவுசெய்து',
      ml: 'ദയവായി',
      mr: 'कृपया',
      bn: 'অনুগ্রহ করে',
      gu: 'કૃપા કરીને',
      pa: 'ਕਿਰਪਾ ਕਰਕੇ',
    },
    verifiedVideoPath: null,
    imagePath: null,
    annotationSource: 'AI4Bharat INCLUDE (Zenodo 4010759)',
    verificationStatus: 'verified_metadata',
    datasetName: 'INCLUDE',
  },
  {
    id: 10,
    signId: 'ISL-INC-010',
    islGloss: 'SCHOOL',
    englishMeaning: 'School',
    category: 'Places',
    languageMappings: {
      en: 'School',
      hi: 'विद्यालय',
      kn: 'ಶಾಲೆ',
      te: 'పాఠశాల',
      ta: 'பள்ளி',
      ml: 'സ്കൂൾ',
      mr: 'शाळा',
      bn: 'বিদ্যালয়',
      gu: 'શાળા',
      pa: 'ਸਕੂਲ',
    },
    verifiedVideoPath: null,
    imagePath: null,
    annotationSource: 'AI4Bharat INCLUDE (Zenodo 4010759)',
    verificationStatus: 'verified_metadata',
    datasetName: 'INCLUDE',
  },
  {
    id: 11,
    signId: 'ISL-INC-011',
    islGloss: 'HOME',
    englishMeaning: 'Home',
    category: 'Places',
    languageMappings: {
      en: 'Home',
      hi: 'घर',
      kn: 'ಮನೆ',
      te: 'ఇల్లు',
      ta: 'வீடு',
      ml: 'വീട്',
      mr: 'घर',
      bn: 'বাড়ি',
      gu: 'ઘર',
      pa: 'ਘਰ',
    },
    verifiedVideoPath: null,
    imagePath: null,
    annotationSource: 'AI4Bharat INCLUDE (Zenodo 4010759)',
    verificationStatus: 'verified_metadata',
    datasetName: 'INCLUDE',
  },
  {
    id: 12,
    signId: 'ISL-INC-012',
    islGloss: 'FOOD',
    englishMeaning: 'Food',
    category: 'Food & Drink',
    languageMappings: {
      en: 'Food',
      hi: 'खाना',
      kn: 'ಆಹಾರ',
      te: 'ఆహారం',
      ta: 'உணவு',
      ml: 'ഭക്ഷണം',
      mr: 'अन्न',
      bn: 'খাবার',
      gu: 'ખોરાક',
      pa: 'ਭੋਜਨ',
    },
    verifiedVideoPath: null,
    imagePath: null,
    annotationSource: 'AI4Bharat INCLUDE (Zenodo 4010759)',
    verificationStatus: 'verified_metadata',
    datasetName: 'INCLUDE',
  },
];

export const ISL_CATEGORIES: string[] = [
  'All',
  ...Array.from(new Set(VERIFIED_ISL_VOCABULARY.map((entry) => entry.category))),
];

export function matchTextToISLVocabulary(
  text: string,
  catalog: ISLVocabularyEntry[] = VERIFIED_ISL_VOCABULARY
): { matches: Array<{ token: string; matched: boolean; entry: ISLVocabularyEntry | null }> } {
  const cleaned = text.trim();
  if (!cleaned) return { matches: [] };

  const words = cleaned
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const matches: Array<{
    token: string;
    matched: boolean;
    entry: ISLVocabularyEntry | null;
  }> = [];

  let i = 0;
  while (i < words.length) {
    // Try two-word phrase match first (e.g., "thank you", "good morning")
    if (i + 1 < words.length) {
      const bigram = `${words[i]} ${words[i + 1]}`.toLowerCase();
      const bigramEntry = catalog.find(
        (item) =>
          item.englishMeaning.toLowerCase() === bigram ||
          item.islGloss.toLowerCase() === bigram ||
          Object.values(item.languageMappings).some(
            (val) => val.toLowerCase() === bigram
          )
      );
      if (bigramEntry) {
        matches.push({
          token: `${words[i]} ${words[i + 1]}`,
          matched: true,
          entry: bigramEntry,
        });
        i += 2;
        continue;
      }
    }

    const unigram = words[i].toLowerCase();
    const unigramEntry = catalog.find(
      (item) =>
        item.englishMeaning.toLowerCase() === unigram ||
        item.islGloss.toLowerCase() === unigram ||
        Object.values(item.languageMappings).some(
          (val) => val.toLowerCase() === unigram
        )
    );

    matches.push({
      token: words[i],
      matched: Boolean(unigramEntry),
      entry: unigramEntry ?? null,
    });
    i += 1;
  }

  return { matches };
}
