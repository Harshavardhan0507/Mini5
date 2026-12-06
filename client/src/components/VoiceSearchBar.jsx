import { useEffect, useRef, useState } from 'react';
import { useLanguage, SUPPORTED_LANGUAGES } from '../context/LanguageContext';
import { Search, Mic, MicOff, X, Volume2 } from 'lucide-react';

/**
 * Search bar with multilingual browser SpeechRecognition supporting
 * English (en-IN), Hindi (hi-IN), Telugu (te-IN), and Kannada (kn-IN).
 */
export default function VoiceSearchBar({
  value,
  onChange,
  onSubmit,
  placeholder,
  searchLabel,
  compact = false
}) {
  const { language, t } = useLanguage();
  const [prevAppLang, setPrevAppLang] = useState(language);
  const [overrideLang, setOverrideLang] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [voiceError, setVoiceError] = useState('');
  const recognitionRef = useRef(null);

  if (language !== prevAppLang) {
    setPrevAppLang(language);
    setOverrideLang(null);
  }

  const activeVoiceLangCode = overrideLang || language || 'en';
  const activeLangEntry =
    SUPPORTED_LANGUAGES.find((entry) => entry.code === activeVoiceLangCode) || SUPPORTED_LANGUAGES[0];

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup abort errors
        }
      }
    };
  }, []);

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    setIsListening(false);
    setInterimText('');
  };

  const startVoiceSearch = () => {
    setVoiceError('');

    if (isListening) {
      stopListening();
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceError(t.shop.voiceUnsupported || 'Voice search is not supported in this browser.');
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = activeLangEntry.speechLang;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.continuous = false;

      recognition.onstart = () => {
        setIsListening(true);
        setInterimText('');
        setVoiceError('');
      };

      recognition.onresult = (event) => {
        let finalTranscript = '';
        let interim = '';

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const transcript = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interim += transcript;
          }
        }

        if (interim) {
          setInterimText(interim.trim());
        }

        if (finalTranscript.trim()) {
          const clean = finalTranscript.trim();
          setInterimText('');
          onChange(clean);
          onSubmit?.(clean);
        }
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        setInterimText('');
        if (event.error === 'no-speech') {
          setVoiceError(t.shop.voiceNoSpeech || 'No speech detected. Please try again.');
        } else if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setVoiceError(t.shop.voiceDenied || 'Microphone access was denied.');
        } else if (event.error !== 'aborted') {
          setVoiceError(t.shop.voiceError || 'Could not capture voice input.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimText('');
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceError(t.shop.voiceError || 'Could not start voice search.');
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    onSubmit?.(value);
  };

  const handleClear = () => {
    onChange('');
    setVoiceError('');
    setInterimText('');
    onSubmit?.('');
  };

  return (
    <div className={compact ? 'w-full space-y-2' : 'max-w-2xl mx-auto space-y-2.5'}>
      <form onSubmit={handleFormSubmit} className="relative flex items-center">
        <Search className="w-5 h-5 text-slate-400 absolute left-4 pointer-events-none" aria-hidden="true" />
        <label htmlFor={compact ? 'home-voice-search' : 'product-search'} className="sr-only">
          {placeholder || t.shop.searchPlaceholder}
        </label>
        <input
          id={compact ? 'home-voice-search' : 'product-search'}
          type="text"
          value={interimText || value}
          onChange={(e) => {
            setInterimText('');
            onChange(e.target.value);
          }}
          placeholder={isListening ? t.shop.listening : placeholder || t.shop.searchPlaceholder}
          className={`w-full pl-12 ${
            value ? 'pr-44' : 'pr-36'
          } py-3 bg-white border ${
            isListening ? 'border-rose-400 ring-2 ring-rose-200' : 'border-slate-300'
          } rounded-2xl text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-agro-500 focus:border-transparent transition`}
        />

        <div className="absolute right-2 flex items-center gap-1.5">
          {value && !isListening && (
            <button
              type="button"
              onClick={handleClear}
              aria-label={t.shop.clearSearch || 'Clear'}
              title={t.shop.clearSearch || 'Clear'}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={startVoiceSearch}
            aria-label={isListening ? t.shop.stopListening : t.shop.voiceSearch}
            title={`${t.shop.voiceSearch} (${activeLangEntry.native})`}
            className={`p-2 rounded-xl transition flex items-center gap-1 text-xs font-bold ${
              isListening
                ? 'bg-rose-600 text-white animate-pulse shadow-sm'
                : 'bg-agro-50 text-agro-700 hover:bg-agro-100 border border-agro-200'
            }`}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <button
            type="submit"
            className="px-4 py-2 bg-agro-600 hover:bg-agro-700 text-white rounded-xl text-xs font-bold transition"
          >
            {searchLabel || t.shop.searchBtn || 'Search'}
          </button>
        </div>
      </form>

      {/* Voice Language Selector Pills */}
      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 text-[11px]">
        <span className="inline-flex items-center gap-1 text-slate-500 font-semibold mr-1">
          <Volume2 className="w-3.5 h-3.5 text-agro-600" />
          <span>{t.shop.voiceLang || 'Voice language'}:</span>
        </span>
        {SUPPORTED_LANGUAGES.map((lang) => {
          const selected = activeLangEntry.code === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => {
                setOverrideLang(lang.code);
                setVoiceError('');
                if (isListening) stopListening();
              }}
              aria-pressed={selected}
              className={`px-2.5 py-1 rounded-lg font-semibold transition ${
                selected
                  ? 'bg-agro-600 text-white shadow-2xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {lang.native}
            </button>
          );
        })}
      </div>

      {isListening && (
        <div
          aria-live="polite"
          className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 flex items-center justify-between gap-2"
        >
          <span className="flex items-center gap-2 font-medium">
            <span className="w-2 h-2 rounded-full bg-rose-600 animate-ping" />
            <span>
              {t.shop.listening} ({activeLangEntry.native})
            </span>
          </span>
          <button
            type="button"
            onClick={stopListening}
            className="text-[11px] font-bold underline hover:text-rose-900"
          >
            {t.shop.stopListening}
          </button>
        </div>
      )}

      {voiceError && (
        <div role="alert" className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          {voiceError}
        </div>
      )}
    </div>
  );
}
