import React, { useState } from 'react';
import {
  Sparkles,
  Wand2,
  Copy,
  Check,
  Send,
  AlertCircle,
  FileText,
  Volume2
} from 'lucide-react';

interface ScriptLabProps {
  onUseScriptInStudio: (scriptText: string) => void;
  langMode: 'hi' | 'en';
}

export const ScriptLab: React.FC<ScriptLabProps> = ({
  onUseScriptInStudio,
  langMode,
}) => {
  const [topic, setTopic] = useState('');
  const [language, setLanguage] = useState<'Hindi' | 'Hinglish' | 'English'>('Hindi');
  const [scriptType, setScriptType] = useState<'single' | 'dialogue'>('single');
  const [tone, setTone] = useState('Engaging & Expressive');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedScript, setGeneratedScript] = useState('');
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const quickIdeas = [
    { label: '🚀 AI Revolution (Hinglish Reel)', prompt: '30-second viral YouTube Shorts script on how AI is changing jobs in 2026, energetic tone, include pauses and hooks', lang: 'Hinglish' },
    { label: '📖 जादुई कहानी (Hindi Story)', prompt: 'एक पुरानी हवेली और उसमें बजने वाली जादुई बांसुरी की रहस्यमयी कहानी, भावुक और रोमांचक', lang: 'Hindi' },
    { label: '🔥 परीक्षा मोटिवेशन (Hindi Motivation)', prompt: 'एग्जाम देने जा रहे छात्रों के लिए जोश भर देने वाला मोटिवेशनल भाषण', lang: 'Hindi' },
    { label: '🎙️ Tech Podcast Banter', prompt: 'Two friends talking casually about why smart glasses will replace phones, humorous with natural laughs', lang: 'English' },
  ];

  const handleGenerateScript = async () => {
    if (!topic.trim()) {
      setErrorMsg(
        langMode === 'hi'
          ? 'कृपया कोई विषय या आइडिया लिखें।'
          : 'Please enter a topic or prompt for the script.'
      );
      return;
    }

    setIsGenerating(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/script/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `Topic: ${topic}. Tone: ${tone}. Include natural speech burst tags like <breath> or <laugh> where effective for spoken delivery.`,
          mode: scriptType,
          language,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.script) {
        throw new Error(data.error || 'Failed to generate script.');
      }

      setGeneratedScript(data.script);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Error generating script.');
    } finally {
      setIsGenerating(false);
    }
  };

  const copyScript = () => {
    navigator.clipboard.writeText(generatedScript);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
          <FileText className="w-5 h-5 text-indigo-400" />
          {langMode === 'hi'
            ? 'AI स्क्रिप्ट लेखक और एनहांसर (Script Lab)'
            : 'AI Voiceover & Podcast Script Lab'}
        </h3>
        <p className="text-xs text-slate-400 mt-0.5">
          {langMode === 'hi'
            ? 'Gemini 3.8 Flash से बोलचाल के लिए बिल्कुल उपयुक्त स्क्रिप्ट्स लिखवाएं, फिर सीधे आवाज़ बनाएं'
            : 'Generate spoken-ready voiceover scripts, podcast dialogues, and reel hooks with speech markers'}
        </p>
      </div>

      {/* Idea Quick Pills */}
      <div className="space-y-2">
        <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          {langMode === 'hi' ? 'क्विक आइडियाज (क्लिक करें):' : 'Quick Prompt Starters:'}
        </label>
        <div className="flex flex-wrap gap-2">
          {quickIdeas.map((idea, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setTopic(idea.prompt);
                setLanguage(idea.lang as any);
              }}
              className="px-3 py-1.5 text-xs rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-indigo-500/50 text-slate-300 transition-colors cursor-pointer"
            >
              {idea.label}
            </button>
          ))}
        </div>
      </div>

      {/* Settings Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Language */}
        <div>
          <label className="text-xs font-semibold text-slate-400 block mb-1.5">
            {langMode === 'hi' ? 'भाषा (Language):' : 'Language:'}
          </label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as any)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="Hindi">हिंदी (Hindi)</option>
            <option value="Hinglish">हिंग्लिश (Hinglish)</option>
            <option value="English">English</option>
          </select>
        </div>

        {/* Script Format */}
        <div>
          <label className="text-xs font-semibold text-slate-400 block mb-1.5">
            {langMode === 'hi' ? 'फॉर्मेट (Format):' : 'Format:'}
          </label>
          <select
            value={scriptType}
            onChange={(e) => setScriptType(e.target.value as any)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="single">Single Voice Narration (कथा / स्पीच)</option>
            <option value="dialogue">Dual-Speaker Conversation (2 लोग बातचीत)</option>
          </select>
        </div>

        {/* Tone */}
        <div>
          <label className="text-xs font-semibold text-slate-400 block mb-1.5">
            {langMode === 'hi' ? 'टोन (Tone):' : 'Tone:'}
          </label>
          <select
            value={tone}
            onChange={(e) => setTone(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="Engaging & Expressive">Engaging & Expressive</option>
            <option value="Viral Reels / Punchy YouTube Shorts">Viral Reels / Punchy Shorts</option>
            <option value="Heartfelt Emotional Storytelling">Heartfelt Emotional Story</option>
            <option value="Inspiring Motivational Oratory">Inspiring Motivational</option>
            <option value="Deep Mystery & Thriller">Deep Mystery & Suspense</option>
            <option value="Humorous & Casual Banter">Humorous & Casual</option>
          </select>
        </div>
      </div>

      {/* Topic Prompt Input */}
      <div>
        <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 block mb-1.5">
          {langMode === 'hi' ? 'विषय या विचार (Topic Prompt):' : 'Topic or Concept:'}
        </label>
        <textarea
          rows={3}
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder={
            langMode === 'hi'
              ? 'उदा. एक रहस्यमयी गांव की कहानी जहाँ रात को संगीत बजता है...'
              : 'e.g. A suspenseful sci-fi intro explaining time dilation in simple terms...'
          }
          className="w-full p-3.5 text-xs bg-slate-950/80 rounded-xl border border-slate-800 text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/80"
        />
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-800/60 text-rose-300 text-xs flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <div className="flex-1">{errorMsg}</div>
        </div>
      )}

      {/* Generate Script Button */}
      <button
        type="button"
        disabled={isGenerating}
        onClick={handleGenerateScript}
        className="w-full py-3 px-6 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold text-xs shadow-lg shadow-indigo-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
      >
        {isGenerating ? (
          <>
            <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            <span>
              {langMode === 'hi'
                ? 'स्क्रिप्ट तैयार हो रही है (Gemini 3.8 Flash)...'
                : 'Writing Spoken Script...'}
            </span>
          </>
        ) : (
          <>
            <Wand2 className="w-4 h-4" />
            <span>
              {langMode === 'hi' ? 'स्क्रिप्ट तैयार करें' : 'Generate Spoken Script'}
            </span>
          </>
        )}
      </button>

      {/* Generated Script Result */}
      {generatedScript && (
        <div className="p-4 rounded-2xl bg-slate-950/90 border border-indigo-500/30 space-y-3 animate-fadeIn">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-indigo-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              {langMode === 'hi' ? 'तैयार स्क्रिप्ट (Speech Script):' : 'Generated Script:'}
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyScript}
                className="px-2.5 py-1 text-xs rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 transition-colors flex items-center gap-1 cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? (langMode === 'hi' ? 'कॉपी हो गया' : 'Copied!') : (langMode === 'hi' ? 'कॉपी' : 'Copy')}</span>
              </button>

              <button
                type="button"
                onClick={() => onUseScriptInStudio(generatedScript)}
                className="px-3 py-1 text-xs rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium shadow-md shadow-indigo-600/20 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>
                  {langMode === 'hi' ? 'स्पीच स्टूडियो में भेजें 🎙️' : 'Send to Speech Studio 🎙️'}
                </span>
              </button>
            </div>
          </div>

          <div className="p-3.5 bg-slate-900/80 rounded-xl border border-slate-800/80 text-xs text-slate-200 whitespace-pre-wrap leading-relaxed font-mono">
            {generatedScript}
          </div>
        </div>
      )}
    </div>
  );
};
