import type { LanguageConfig } from '../types';

export const SUPPORTED_LANGUAGES: LanguageConfig[] = [
  { code: 'en', bcp47: 'en-IN', name: 'English', nativeName: 'English' },
  { code: 'hi', bcp47: 'hi-IN', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'kn', bcp47: 'kn-IN', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'te', bcp47: 'te-IN', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'ta', bcp47: 'ta-IN', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'ml', bcp47: 'ml-IN', name: 'Malayalam', nativeName: 'മലയാളം' },
  { code: 'mr', bcp47: 'mr-IN', name: 'Marathi', nativeName: 'मराठी' },
  { code: 'bn', bcp47: 'bn-IN', name: 'Bengali', nativeName: 'বাংলা' },
  { code: 'gu', bcp47: 'gu-IN', name: 'Gujarati', nativeName: 'ગુજરાતી' },
  { code: 'pa', bcp47: 'pa-IN', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ' },
];

export function getLanguageByCode(code: string): LanguageConfig {
  return (
    SUPPORTED_LANGUAGES.find((lang) => lang.code === code) ??
    SUPPORTED_LANGUAGES[0]
  );
}

/**
 * Checks browser SpeechSynthesis voices for the requested language without
 * assuming every Indian language voice is pre-installed on the user's OS.
 */
export function getVoicesForLanguage(
  allVoices: SpeechSynthesisVoice[],
  langCode: string
): SpeechSynthesisVoice[] {
  const config = getLanguageByCode(langCode);
  const exactMatches = allVoices.filter(
    (voice) => voice.lang.toLowerCase() === config.bcp47.toLowerCase()
  );
  if (exactMatches.length > 0) {
    return exactMatches;
  }
  return allVoices.filter((voice) =>
    voice.lang.toLowerCase().startsWith(config.code.toLowerCase())
  );
}
