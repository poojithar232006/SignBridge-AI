import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Info,
  Search,
  Video,
  Volume2,
} from 'lucide-react';
import { fetchVocabulary, isDjangoConfigured } from '../services/signBridgeApi';
import type { AppView, ISLVocabularyEntry } from '../types';
import {
  ISL_CATEGORIES,
  VERIFIED_ISL_VOCABULARY,
} from '../utils/islVocabulary';

interface ISLDictionaryPageProps {
  onNavigate: (view: AppView) => void;
}

export function ISLDictionaryPage({ onNavigate }: ISLDictionaryPageProps) {
  const [entries, setEntries] = useState<ISLVocabularyEntry[]>(
    VERIFIED_ISL_VOCABULARY
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedEntry, setSelectedEntry] = useState<ISLVocabularyEntry | null>(
    VERIFIED_ISL_VOCABULARY[0]
  );

  useEffect(() => {
    if (!isDjangoConfigured()) return;
    let active = true;
    fetchVocabulary()
      .then((remote) => {
        if (active && remote.length > 0) {
          setEntries(remote);
          setSelectedEntry(remote[0]);
        }
      })
      .catch(() => {
        // Keep documented local metadata when Django is unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(['All', ...ISL_CATEGORIES]);
    entries.forEach((e) => set.add(e.category));
    return Array.from(set);
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      const matchesCategory =
        selectedCategory === 'All' || entry.category === selectedCategory;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        entry.islGloss.toLowerCase().includes(q) ||
        entry.englishMeaning.toLowerCase().includes(q) ||
        entry.signId.toLowerCase().includes(q) ||
        Object.values(entry.languageMappings).some((v) =>
          v.toLowerCase().includes(q)
        )
      );
    });
  }, [entries, searchQuery, selectedCategory]);

  const speakMeaning = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-IN';
    window.speechSynthesis.speak(utterance);
  };

  return (
    <main className="flex-1 bg-slate-50/60 py-8 sm:py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 hover:text-blue-800 transition-colors mb-2"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to Home</span>
            </button>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              ISL Dictionary
            </h1>
            <p className="mt-1 text-sm sm:text-base text-slate-600">
              Verified Indian Sign Language vocabulary metadata from documented
              research datasets.
            </p>
          </div>
        </div>

        {/* Search and Category Filters */}
        <div className="mt-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ISL signs or meanings..."
              aria-label="Search ISL signs"
              className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 py-2.5 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Dictionary Split View */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Vocabulary List */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredEntries.length === 0 ? (
              <div className="sm:col-span-2 bg-white border border-slate-200 rounded-xl p-10 text-center">
                <BookOpen className="w-8 h-8 text-slate-400 mx-auto mb-2" aria-hidden="true" />
                <p className="text-base font-medium text-slate-800">
                  No verified ISL entries match &ldquo;{searchQuery}&rdquo;
                </p>
                <p className="text-sm text-slate-500 mt-1">
                  Try clearing your search or selecting All categories.
                </p>
              </div>
            ) : (
              filteredEntries.map((entry) => {
                const isSelected = selectedEntry?.signId === entry.signId;
                return (
                  <button
                    key={entry.signId}
                    type="button"
                    onClick={() => setSelectedEntry(entry)}
                    className={`text-left bg-white rounded-xl p-5 border transition-colors shadow-sm ${
                      isSelected
                        ? 'border-blue-600 ring-2 ring-blue-600/15'
                        : 'border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
                      <span>{entry.signId}</span>
                      <span>{entry.category}</span>
                    </div>
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      {entry.islGloss}
                    </h2>
                    <p className="text-sm text-slate-600 mt-1">
                      Meaning: {entry.englishMeaning}
                    </p>
                    <p className="text-xs text-blue-700 mt-3 font-medium">
                      {entry.verifiedVideoPath
                        ? 'Verified video ready'
                        : 'Metadata verified · Local video pending'}
                    </p>
                  </button>
                );
              })
            )}
          </div>

          {/* Selected Sign Detail & Playback Panel */}
          <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 shadow-sm sticky top-20">
            {selectedEntry ? (
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-slate-500">
                      {selectedEntry.signId} · {selectedEntry.category}
                    </p>
                    <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">
                      {selectedEntry.islGloss}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakMeaning(selectedEntry.englishMeaning)}
                    aria-label={`Speak ${selectedEntry.englishMeaning}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                  >
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                    <span>Speak</span>
                  </button>
                </div>

                {/* Video Display */}
                <div className="mt-4 aspect-video rounded-lg border border-slate-200 bg-slate-900 flex items-center justify-center overflow-hidden">
                  {selectedEntry.verifiedVideoPath ? (
                    <video
                      src={selectedEntry.verifiedVideoPath}
                      controls
                      playsInline
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="px-5 py-6 text-center">
                      <Video className="w-8 h-8 text-blue-300 mx-auto mb-2" aria-hidden="true" />
                      <p className="text-sm font-medium text-white">
                        Verified ISL Video Asset Not Attached
                      </p>
                      <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                        Download the authentic {selectedEntry.datasetName} dataset
                        locally and mount its video files in Django to play this sign
                        clip. No synthetic or ASL video is substituted.
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-5 space-y-3 text-sm">
                  <div>
                    <span className="text-xs font-medium text-slate-500 block">
                      English Meaning
                    </span>
                    <span className="text-base font-semibold text-slate-900">
                      {selectedEntry.englishMeaning}
                    </span>
                  </div>

                  <div>
                    <span className="text-xs font-medium text-slate-500 block">
                      Annotation Source
                    </span>
                    <span className="text-slate-700">
                      {selectedEntry.annotationSource}
                    </span>
                  </div>

                  <div className="pt-3 border-t border-slate-100">
                    <span className="text-xs font-medium text-slate-500 block mb-2">
                      Indian Language Mappings
                    </span>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {Object.entries(selectedEntry.languageMappings).map(
                        ([code, value]) => (
                          <div
                            key={code}
                            className="bg-slate-50 border border-slate-200/80 rounded-md px-2.5 py-1.5 flex items-center justify-between gap-2"
                          >
                            <span className="uppercase text-slate-500 font-medium">
                              {code}
                            </span>
                            <span className="text-slate-900 font-medium truncate">
                              {value}
                            </span>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-10 text-center text-sm text-slate-500">
                <Info className="w-6 h-6 mx-auto mb-2 text-slate-400" aria-hidden="true" />
                Select an ISL entry to view details.
              </div>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
