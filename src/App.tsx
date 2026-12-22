import React, { useState, useEffect } from 'react';
import { SingleVoiceStudio } from './components/SingleVoiceStudio';
import { DialogueStudio } from './components/DialogueStudio';
import { ScriptLab } from './components/ScriptLab';
import { AudioLibrary } from './components/AudioLibrary';
import { GenerationHistoryItem } from './types/tts';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  Mic,
  Users,
  FileText,
  Music,
  Sparkles,
  Radio,
  Languages,
  CheckCircle2,
  Headphones,
  Smartphone
} from 'lucide-react';

const STORAGE_KEY = 'vaani_ai_speech_history_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<'single' | 'dialogue' | 'script' | 'library'>('single');
  const [langMode, setLangMode] = useState<'hi' | 'en'>('hi');
  const [history, setHistory] = useState<GenerationHistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return [];
  });
  const [externalScriptText, setExternalScriptText] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch (e) {
      console.warn('LocalStorage limit reached for audio storage:', e);
    }
  }, [history]);

  const handleGeneratedItem = (item: GenerationHistoryItem) => {
    setHistory((prev) => [item, ...prev].slice(0, 30));
  };

  const handleDeleteHistoryItem = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearAllHistory = () => {
    if (window.confirm(langMode === 'hi' ? 'क्या आप सभी सहेजे गए ऑडियो हटाना चाहते हैं?' : 'Clear all generated audio clips?')) {
      setHistory([]);
    }
  };

  const handleUseScriptInStudio = (scriptText: string) => {
    setExternalScriptText(scriptText);
    setActiveTab('single');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-indigo-500 selection:text-white">
      {/* Top Ambient Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-64 bg-gradient-to-b from-indigo-900/20 via-purple-900/10 to-transparent blur-3xl pointer-events-none -z-10"></div>

      {/* Main Header / Navigation */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-slate-950/80 border-b border-slate-800/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Logo & Tagline */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-600 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/25 border border-indigo-400/30">
              <Headphones className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-white via-indigo-100 to-indigo-300 bg-clip-text text-transparent">
                  {langMode === 'hi' ? 'वाणी AI' : 'Vaani AI'}
                </span>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 font-semibold tracking-wider">
                  Gemini 3.8 Flash TTS
                </span>
              </div>
              <p className="text-[11px] text-slate-400 -mt-0.5 hidden sm:block">
                {langMode === 'hi'
                  ? 'अल्ट्रा-रियलिस्टिक AI आवाज़ और डायलॉग स्टूडियो'
                  : 'Ultra-Realistic Spoken Voice & Multi-Speaker Studio'}
              </p>
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center gap-3">
            {/* Android Install Button */}
            <PWAInstallButton langMode={langMode} />

            {/* Model Ready Badge */}
            <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/40 border border-emerald-800/50 text-[11px] text-emerald-400 font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>24kHz Studio Output</span>
            </div>

            {/* Language Switcher */}
            <button
              onClick={() => setLangMode(langMode === 'hi' ? 'en' : 'hi')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-200 transition-all cursor-pointer"
              title="Switch language between Hindi and English"
            >
              <Languages className="w-3.5 h-3.5 text-indigo-400" />
              <span>{langMode === 'hi' ? '🇮🇳 हिंदी' : '🌐 English'}</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation Bar */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex overflow-x-auto no-scrollbar border-t border-slate-900">
          <nav className="flex space-x-1 py-1.5">
            <button
              onClick={() => setActiveTab('single')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'single'
                  ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
              }`}
            >
              <Mic className="w-3.5 h-3.5" />
              <span>{langMode === 'hi' ? 'वॉइस स्टूडियो (Single Voice)' : 'Voice Studio (TTS)'}</span>
            </button>

            <button
              onClick={() => setActiveTab('dialogue')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'dialogue'
                  ? 'bg-purple-600/20 text-purple-300 border border-purple-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>{langMode === 'hi' ? 'डायलॉग / पोडकास्ट (2 Speakers)' : 'Podcast & Dialogue'}</span>
              <span className="text-[9px] bg-purple-500/20 text-purple-300 px-1.5 py-0.2 rounded-full border border-purple-500/30">
                PRO
              </span>
            </button>

            <button
              onClick={() => setActiveTab('script')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'script'
                  ? 'bg-cyan-600/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{langMode === 'hi' ? 'स्क्रिप्ट लैब (Script Lab)' : 'AI Script Lab'}</span>
            </button>

            <button
              onClick={() => setActiveTab('library')}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap relative ${
                activeTab === 'library'
                  ? 'bg-amber-600/20 text-amber-300 border border-amber-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              <span>{langMode === 'hi' ? 'लाइब्रेरी (Library)' : 'Audio Library'}</span>
              {history.length > 0 && (
                <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold">
                  {history.length}
                </span>
              )}
            </button>
          </nav>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'single' && (
          <SingleVoiceStudio
            onGenerated={handleGeneratedItem}
            langMode={langMode}
          />
        )}

        {activeTab === 'dialogue' && (
          <DialogueStudio
            onGenerated={handleGeneratedItem}
            langMode={langMode}
          />
        )}

        {activeTab === 'script' && (
          <ScriptLab
            onUseScriptInStudio={handleUseScriptInStudio}
            langMode={langMode}
          />
        )}

        {activeTab === 'library' && (
          <AudioLibrary
            history={history}
            onDelete={handleDeleteHistoryItem}
            onClearAll={handleClearAllHistory}
            onLoadIntoStudio={(txt) => {
              setExternalScriptText(txt);
              setActiveTab('single');
            }}
            langMode={langMode}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/60 py-6 text-center text-xs text-slate-500">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-indigo-400" />
            <span>
              {langMode === 'hi'
                ? 'पावर्ड बाय Google Gemini 3.8 Flash TTS & Flash Lite TTS'
                : 'Powered by Gemini 3.8 Flash TTS & Flash Lite TTS'}
            </span>
          </div>

          <div className="flex items-center gap-4 text-slate-400">
            <span>Supports &lt;breath&gt; &lt;laugh&gt; &lt;gasp&gt; |yeah|</span>
            <span>•</span>
            <span>24,000 Hz Linear PCM to RIFF WAV</span>
          </div>
        </div>
      </footer>

      {/* Offline Connectivity Indicator */}
      <OfflineIndicator />
    </div>
  );
}
