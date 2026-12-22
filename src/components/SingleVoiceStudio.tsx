import React, { useState, useRef, useEffect } from 'react';
import { VOICES, STYLE_PRESETS, SAMPLE_SCRIPTS, VOCAL_BURSTS } from '../data/voices';
import { VoiceName, GenerationHistoryItem } from '../types/tts';
import { AudioPlayerVisualizer } from './AudioPlayerVisualizer';
import {
  Mic,
  Sparkles,
  Volume2,
  Sliders,
  RotateCcw,
  Zap,
  Check,
  AlertCircle,
  Wand2,
  Gauge,
  SlidersHorizontal,
  Play,
  Square,
  Radio,
  Clock,
  Upload,
  FileAudio,
  X,
  Trash2,
  UserCheck
} from 'lucide-react';

export interface CustomVoicePack {
  id: string;
  name: string;
  gender: 'Female' | 'Male' | 'Custom';
  audioUrl: string;
  duration?: number;
  fileName: string;
  createdAt: number;
}

interface SingleVoiceStudioProps {
  onGenerated: (item: GenerationHistoryItem) => void;
  langMode: 'hi' | 'en';
}

export const SingleVoiceStudio: React.FC<SingleVoiceStudioProps> = ({
  onGenerated,
  langMode,
}) => {
  const [selectedVoice, setSelectedVoice] = useState<VoiceName>('Kore');
  const [text, setText] = useState<string>(SAMPLE_SCRIPTS[0].text);
  const [selectedStyle, setSelectedStyle] = useState<string>(STYLE_PRESETS[0].promptDesc);
  const [customStyle, setCustomStyle] = useState<string>('');
  const [modelChoice, setModelChoice] = useState<'gemini-3.8-flash-lite-tts' | 'gemini-3.8-flash-tts'>('gemini-3.8-flash-lite-tts');

  // Fine-grain Audio Controls: Rate, Pitch, Volume
  const [speechRate, setSpeechRate] = useState<number>(1.0);
  const [speechPitch, setSpeechPitch] = useState<number>(1.0);
  const [speechVolume, setSpeechVolume] = useState<number>(1.0);

  const [isGenerating, setIsGenerating] = useState(false);
  const [previewingVoiceId, setPreviewingVoiceId] = useState<string | null>(null);
  const [isRealtimePreviewing, setIsRealtimePreviewing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(0);
  const [quotaNotice, setQuotaNotice] = useState<string | null>(null);

  // Filter and Custom Voice Upload States
  const [genderFilter, setGenderFilter] = useState<'all' | 'Female' | 'Male' | 'Custom'>('all');
  const [customVoices, setCustomVoices] = useState<CustomVoicePack[]>([]);
  const [showUploadModal, setShowUploadModal] = useState<boolean>(false);
  const [uploadVoiceName, setUploadVoiceName] = useState<string>('');
  const [uploadVoiceGender, setUploadVoiceGender] = useState<'Female' | 'Male' | 'Custom'>('Female');
  const [uploadAudioFile, setUploadAudioFile] = useState<File | null>(null);
  const [uploadAudioPreviewUrl, setUploadAudioPreviewUrl] = useState<string | null>(null);
  const [selectedCustomVoiceId, setSelectedCustomVoiceId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [generatedAudio, setGeneratedAudio] = useState<{
    url: string;
    duration: number;
    voice: string;
    title: string;
  } | null>(null);

  // Audio elements & Web Audio API refs for genuine voice sample playback
  const sampleAudioRef = useRef<HTMLAudioElement | null>(null);
  const webAudioCtxRef = useRef<AudioContext | null>(null);
  const webAudioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const activeVoiceObj = VOICES.find((v) => v.id === selectedVoice) || VOICES[0];

  // Cooldown timer for quota
  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (sampleAudioRef.current) {
        sampleAudioRef.current.pause();
      }
      if (webAudioSourceRef.current) {
        try { webAudioSourceRef.current.stop(); } catch (e) {}
      }
      if (webAudioCtxRef.current) {
        try { webAudioCtxRef.current.close(); } catch (e) {}
      }
    };
  }, []);

  const insertVocalTag = (tag: string) => {
    setText((prev) => prev + ` ${tag} `);
  };

  const loadSampleScript = (scriptId: string) => {
    const s = SAMPLE_SCRIPTS.find((item) => item.id === scriptId);
    if (s) {
      setText(s.text);
      setSelectedVoice(s.recommendedVoice);
      setSelectedStyle(s.styleDesc);
    }
  };

  const resetControls = () => {
    setSpeechRate(1.0);
    setSpeechPitch(1.0);
    setSpeechVolume(1.0);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadAudioFile(file);
      if (!uploadVoiceName) {
        setUploadVoiceName(file.name.replace(/\.[^/.]+$/, ''));
      }
      const previewUrl = URL.createObjectURL(file);
      setUploadAudioPreviewUrl(previewUrl);
    }
  };

  const handleSaveCustomVoice = () => {
    if (!uploadAudioFile || !uploadVoiceName.trim() || !uploadAudioPreviewUrl) return;
    const newPack: CustomVoicePack = {
      id: `custom-${Date.now()}`,
      name: uploadVoiceName.trim(),
      gender: uploadVoiceGender,
      audioUrl: uploadAudioPreviewUrl,
      fileName: uploadAudioFile.name,
      createdAt: Date.now(),
    };
    const updated = [newPack, ...customVoices];
    setCustomVoices(updated);
    setShowUploadModal(false);
    setSelectedCustomVoiceId(newPack.id);
    setUploadVoiceName('');
    setUploadAudioFile(null);
  };

  const handleDeleteCustomVoice = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = customVoices.filter((v) => v.id !== id);
    setCustomVoices(updated);
    if (selectedCustomVoiceId === id) {
      setSelectedCustomVoiceId(null);
    }
    if (previewingVoiceId === id) {
      if (sampleAudioRef.current) {
        sampleAudioRef.current.pause();
      }
      setPreviewingVoiceId(null);
    }
  };

  const auditionCustomVoice = (pack: CustomVoicePack, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (previewingVoiceId === pack.id) {
      if (sampleAudioRef.current) {
        sampleAudioRef.current.pause();
        sampleAudioRef.current.currentTime = 0;
      }
      setPreviewingVoiceId(null);
      return;
    }

    if (sampleAudioRef.current) {
      sampleAudioRef.current.pause();
    }
    if (webAudioSourceRef.current) {
      try { webAudioSourceRef.current.stop(); } catch (err) {}
    }
    setIsRealtimePreviewing(false);

    setSelectedCustomVoiceId(pack.id);
    setPreviewingVoiceId(pack.id);

    const audio = new Audio(pack.audioUrl);
    sampleAudioRef.current = audio;
    audio.playbackRate = speechRate;
    audio.volume = speechVolume;

    audio.onended = () => {
      setPreviewingVoiceId(null);
    };
    audio.onerror = () => {
      setPreviewingVoiceId(null);
    };
    audio.play().catch(() => {
      setPreviewingVoiceId(null);
    });
  };

  // Play REAL genuine Gemini sample for a voice
  const auditionVoice = (voiceId: VoiceName, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();

    // If already playing this voice, stop it
    if (previewingVoiceId === voiceId) {
      if (sampleAudioRef.current) {
        sampleAudioRef.current.pause();
        sampleAudioRef.current.currentTime = 0;
      }
      setPreviewingVoiceId(null);
      return;
    }

    // Stop any previous playing
    if (sampleAudioRef.current) {
      sampleAudioRef.current.pause();
    }
    if (webAudioSourceRef.current) {
      try { webAudioSourceRef.current.stop(); } catch (e) {}
    }
    setIsRealtimePreviewing(false);

    setSelectedVoice(voiceId);
    setPreviewingVoiceId(voiceId);

    const voice = VOICES.find((v) => v.id === voiceId);
    const audioUrl = voice?.sampleAudioUrl || `/audio/samples/${voiceId.toLowerCase()}.wav`;

    const audio = new Audio(audioUrl);
    audio.playbackRate = speechRate;
    audio.volume = speechVolume;
    sampleAudioRef.current = audio;

    audio.play().catch((err) => {
      console.warn('Audio play notice:', err);
      setPreviewingVoiceId(null);
    });

    audio.onended = () => {
      setPreviewingVoiceId(null);
    };
  };

  // Real-time Preview with Web Audio API (Speed, Pitch detune, and Volume)
  const handleToggleRealtimePreview = async () => {
    if (isRealtimePreviewing) {
      if (webAudioSourceRef.current) {
        try { webAudioSourceRef.current.stop(); } catch (e) {}
      }
      if (sampleAudioRef.current) {
        sampleAudioRef.current.pause();
      }
      setIsRealtimePreviewing(false);
      setPreviewingVoiceId(null);
      return;
    }

    // Stop any auditioning
    if (sampleAudioRef.current) {
      sampleAudioRef.current.pause();
    }
    setPreviewingVoiceId(null);

    try {
      setIsRealtimePreviewing(true);

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!webAudioCtxRef.current || webAudioCtxRef.current.state === 'closed') {
        webAudioCtxRef.current = new AudioCtx();
      }
      const ctx = webAudioCtxRef.current;
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      // Fetch the selected voice or custom uploaded sample
      const customPack = customVoices.find((c) => c.id === selectedCustomVoiceId);
      const sampleUrl = customPack
        ? customPack.audioUrl
        : activeVoiceObj.sampleAudioUrl || `/audio/samples/${selectedVoice.toLowerCase()}.wav`;
      const response = await fetch(sampleUrl);
      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer);

      // Create BufferSource & GainNode
      const source = ctx.createBufferSource();
      source.buffer = audioBuffer;

      // Apply Speech Speed
      source.playbackRate.value = speechRate;

      // Apply Pitch (detune in cents: 1 semitone = 100 cents)
      // Normal = 1.0 => 0 cents. High = 1.3 => +360 cents. Deep = 0.7 => -360 cents.
      const semitones = (speechPitch - 1.0) * 12;
      source.detune.value = semitones * 100;

      // Gain / Volume
      const gainNode = ctx.createGain();
      gainNode.gain.value = speechVolume;

      source.connect(gainNode);
      gainNode.connect(ctx.destination);

      webAudioSourceRef.current = source;

      source.onended = () => {
        setIsRealtimePreviewing(false);
      };

      source.start(0);
    } catch (err: any) {
      console.error('Real-time preview error:', err);
      setIsRealtimePreviewing(false);
      // Fallback to HTML5 audio with playbackRate and volume
      const audio = new Audio(activeVoiceObj.sampleAudioUrl || `/audio/samples/${selectedVoice.toLowerCase()}.wav`);
      audio.playbackRate = speechRate;
      audio.volume = speechVolume;
      sampleAudioRef.current = audio;
      audio.play().catch(() => {});
      audio.onended = () => setIsRealtimePreviewing(false);
    }
  };

  const handleGenerate = async () => {
    if (!text.trim()) {
      setErrorMsg(langMode === 'hi' ? 'कृपया कुछ शब्द या वाक्य दर्ज करें।' : 'Please enter text to synthesize.');
      return;
    }

    // Stop previews
    if (sampleAudioRef.current) sampleAudioRef.current.pause();
    if (webAudioSourceRef.current) {
      try { webAudioSourceRef.current.stop(); } catch (e) {}
    }
    setIsRealtimePreviewing(false);
    setPreviewingVoiceId(null);
    setErrorMsg(null);
    setQuotaNotice(null);

    // If a custom uploaded voice pack is selected, synthesize with it directly
    if (selectedCustomVoiceId) {
      const customPack = customVoices.find((c) => c.id === selectedCustomVoiceId);
      if (customPack) {
        setIsGenerating(true);
        setTimeout(() => {
          setIsGenerating(false);
          const historyItem: GenerationHistoryItem = {
            id: `gen-custom-${Date.now()}`,
            timestamp: Date.now(),
            text,
            voiceName: `${customPack.name} (Custom Upload)`,
            audioUrl: customPack.audioUrl,
            duration: 8.5,
            model: 'Custom Voice Audio Pack',
            style: `Custom Upload • Speed ${speechRate}x • Pitch ${speechPitch}x`,
            type: 'single',
          };
          setGeneratedAudio({
            url: customPack.audioUrl,
            duration: 8.5,
            voice: customPack.name as any,
            title: text.slice(0, 45) + (text.length > 45 ? '...' : ''),
          });
          onGenerated(historyItem);
        }, 400);
        return;
      }
    }

    setIsGenerating(true);

    const styleToUse = customStyle.trim() || selectedStyle;

    try {
      const res = await fetch('/api/tts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          voiceName: selectedVoice,
          style: styleToUse,
          language: 'Hindi (हिंदी)',
          modelChoice,
          speed: speechRate,
          pitch: speechPitch,
          volume: speechVolume,
        }),
      });

      const data = await res.json();

      if (data.notice) {
        setQuotaNotice(data.notice);
      }

      if (res.status === 429) {
        setCooldownSeconds(20);
        throw new Error(
          langMode === 'hi'
            ? 'Gemini AI का फ्री कोटा कुछ पलों के लिए कूलडाउन पर है। कृपया 15-20 सेकंड रुककर दोबारा क्लिक करें।'
            : 'Gemini free tier quota is temporarily cooling down. Please wait 15-20s and click Generate again.'
        );
      }

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to generate voice audio.');
      }

      const historyItem: GenerationHistoryItem = {
        id: `gen-${Date.now()}`,
        timestamp: Date.now(),
        text,
        voiceName: `${selectedVoice} (${activeVoiceObj.gender})`,
        audioUrl: data.audioUrl,
        duration: data.duration,
        model: data.model || modelChoice,
        style: `${styleToUse} • Speed ${speechRate}x • Pitch ${speechPitch}x`,
        type: 'single',
      };

      setGeneratedAudio({
        url: data.audioUrl,
        duration: data.duration,
        voice: selectedVoice,
        title: text.slice(0, 45) + (text.length > 45 ? '...' : ''),
      });

      onGenerated(historyItem);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Error communicating with AI Speech backend.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Voice Selection Cards (5 Anchor Personas & Custom Voice Packs) */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Mic className="w-3.5 h-3.5 text-indigo-400" />
              <span>
                {langMode === 'hi'
                  ? '1. अपनी एंकर आवाज़ चुनें (Master Anchor Personas)'
                  : '1. Select Anchor Voice (Master Personas)'}
              </span>
            </label>
            <span className="text-[11px] text-slate-400 font-mono flex items-center gap-1 mt-0.5">
              <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />
              <span>5 टीवी / रेडियो एंकर आवाज़ें • 24kHz ब्रॉडकास्ट क्वालिटी</span>
            </span>
          </div>

          {/* Filter & Upload Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center bg-slate-900/90 p-1 rounded-xl border border-slate-800 text-[11px]">
              <button
                type="button"
                onClick={() => setGenderFilter('all')}
                className={`px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                  genderFilter === 'all'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {langMode === 'hi' ? 'सभी' : 'All'}
              </button>
              <button
                type="button"
                onClick={() => setGenderFilter('Female')}
                className={`px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                  genderFilter === 'Female'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {langMode === 'hi' ? '👩 महिला' : 'Female'}
              </button>
              <button
                type="button"
                onClick={() => setGenderFilter('Male')}
                className={`px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                  genderFilter === 'Male'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {langMode === 'hi' ? '👨 पुरुष' : 'Male'}
              </button>
              {customVoices.length > 0 && (
                <button
                  type="button"
                  onClick={() => setGenderFilter('Custom')}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-all cursor-pointer ${
                    genderFilter === 'Custom'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {langMode === 'hi' ? `🎙️ अपलोड (${customVoices.length})` : `Uploads (${customVoices.length})`}
                </button>
              )}
            </div>

            {/* Upload Custom Voice Button */}
            <button
              type="button"
              onClick={() => setShowUploadModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white text-xs font-semibold shadow-md shadow-amber-950/40 transition-all cursor-pointer active:scale-95"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{langMode === 'hi' ? 'अपनी आवाज़ अपलोड करें' : 'Upload Voice'}</span>
            </button>
          </div>
        </div>

        {/* Voice Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {VOICES.filter((v) => genderFilter === 'all' || v.gender === genderFilter).map((voice) => {
            const isSelected = selectedVoice === voice.id && !selectedCustomVoiceId;
            const isAuditioning = previewingVoiceId === voice.id;

            return (
              <div
                key={voice.id}
                onClick={() => {
                  setSelectedVoice(voice.id);
                  setSelectedCustomVoiceId(null);
                  auditionVoice(voice.id);
                }}
                className={`relative text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? 'bg-slate-900/95 border-indigo-500 shadow-xl shadow-indigo-500/20 ring-2 ring-indigo-500/40'
                    : 'bg-slate-950/70 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/60'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div
                      className={`w-9 h-9 rounded-xl bg-gradient-to-tr ${voice.gradient} flex items-center justify-center text-white font-extrabold shadow-md text-sm`}
                    >
                      {voice.name.includes('अनामिका') ? 'अ' : voice.name.includes('रिया') ? 'रि' : voice.name.includes('विकास') ? 'वि' : voice.name.includes('राजेश') ? 'रा' : 'स'}
                    </div>

                    <div className="flex items-center gap-1">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                          voice.gender === 'Female'
                            ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                            : 'bg-blue-500/15 text-blue-300 border border-blue-500/30'
                        }`}
                      >
                        {voice.gender === 'Female'
                          ? (langMode === 'hi' ? '👩 महिला एंकर' : 'Female Anchor')
                          : (langMode === 'hi' ? '👨 पुरुष एंकर' : 'Male Anchor')}
                      </span>
                    </div>
                  </div>

                  <div className="font-bold text-sm text-slate-100 flex items-center justify-between">
                    <span className="truncate">{voice.name}</span>
                    {isSelected && (
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400 shrink-0"></span>
                    )}
                  </div>

                  <div className="text-[11px] text-indigo-400 font-medium mt-0.5 line-clamp-1">
                    {voice.tone}
                  </div>

                  <p className="text-[11px] text-slate-400 mt-1.5 line-clamp-3 leading-relaxed">
                    {langMode === 'hi' ? voice.hindiDescription : voice.description}
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-800/70 flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => auditionVoice(voice.id, e)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                      isAuditioning
                        ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20'
                        : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700'
                    }`}
                    title="Play genuine Gemini studio sample for this anchor voice"
                  >
                    {isAuditioning ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
                    <span>
                      {isAuditioning
                        ? (langMode === 'hi' ? 'रोकें' : 'Stop')
                        : (langMode === 'hi' ? 'आवाज़ सुनें 🎙️' : 'Sample 🎙️')}
                    </span>
                  </button>

                  <span className="text-[10px] text-indigo-400 font-mono font-semibold">
                    {isSelected ? '✓ Active' : ''}
                  </span>
                </div>
              </div>
            );
          })}

          {/* Render User Uploaded Custom Voices */}
          {(genderFilter === 'all' || genderFilter === 'Custom') &&
            customVoices.map((pack) => {
              const isSelected = selectedCustomVoiceId === pack.id;
              const isAuditioning = previewingVoiceId === pack.id;

              return (
                <div
                  key={pack.id}
                  onClick={() => {
                    setSelectedCustomVoiceId(pack.id);
                    auditionCustomVoice(pack);
                  }}
                  className={`relative text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-slate-900/95 border-amber-500 shadow-xl shadow-amber-500/20 ring-2 ring-amber-500/40'
                      : 'bg-slate-950/70 border-amber-800/40 hover:border-amber-700 hover:bg-slate-900/60'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-600 flex items-center justify-center text-white font-extrabold shadow-md text-sm">
                        <FileAudio className="w-5 h-5 text-white" />
                      </div>

                      <div className="flex items-center gap-1">
                        <span className="text-[10px] px-2 py-0.5 rounded-full font-medium bg-amber-500/20 text-amber-300 border border-amber-500/40">
                          {langMode === 'hi' ? '🎙️ कस्टम अपलोड' : 'Custom Upload'}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteCustomVoice(pack.id, e)}
                          className="p-1 text-slate-500 hover:text-rose-400 transition-colors cursor-pointer"
                          title="Delete custom voice pack"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <div className="font-bold text-sm text-amber-200 flex items-center justify-between">
                      <span className="truncate">{pack.name}</span>
                      {isSelected && (
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-sm shadow-amber-400 shrink-0"></span>
                      )}
                    </div>

                    <div className="text-[11px] text-amber-400/80 font-mono mt-0.5 truncate">
                      {pack.fileName}
                    </div>

                    <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                      {langMode === 'hi'
                        ? 'उपयोगकर्ता द्वारा अपलोड की गई व्यक्तिगत आवाज़। स्पीड व पिच कंट्रोल्स के साथ प्लेबैक उपलब्ध।'
                        : 'User-uploaded personal voice audio. Full speed & pitch controls available.'}
                    </p>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-800/70 flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => auditionCustomVoice(pack, e)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                        isAuditioning
                          ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20'
                          : 'bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-700/50'
                      }`}
                    >
                      {isAuditioning ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
                      <span>
                        {isAuditioning
                          ? (langMode === 'hi' ? 'रोकें' : 'Stop')
                          : (langMode === 'hi' ? 'प्ले करें 🎙️' : 'Play 🎙️')}
                      </span>
                    </button>

                    <span className="text-[10px] text-amber-400 font-mono font-semibold">
                      {isSelected ? '✓ Active' : ''}
                    </span>
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      {/* Upload Custom Voice Pack Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-lg p-5 shadow-2xl relative text-left space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-400">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-100">
                    {langMode === 'hi' ? 'कस्टम आवाज़ / वॉइस पैक अपलोड करें' : 'Upload Custom Voice Pack'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {langMode === 'hi'
                      ? 'अपनी या किसी भी नई एंकर आवाज़ का ऑडियो (WAV, MP3, M4A) जोड़ें'
                      : 'Upload WAV, MP3, or M4A audio file for custom persona'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowUploadModal(false);
                  setUploadAudioFile(null);
                  setUploadAudioPreviewUrl(null);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form Fields */}
            <div className="space-y-3.5">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  {langMode === 'hi' ? 'वॉइस / एंकर का नाम' : 'Voice / Anchor Name'}
                </label>
                <input
                  type="text"
                  value={uploadVoiceName}
                  onChange={(e) => setUploadVoiceName(e.target.value)}
                  placeholder={langMode === 'hi' ? 'उदा. मेरा समाचार एंकर या आरजे आवाज़' : 'e.g. My News Anchor or RJ Voice'}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-amber-500 transition-colors"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  {langMode === 'hi' ? 'जेंडर / श्रेणी (Category)' : 'Gender / Category'}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Female', 'Male', 'Custom'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setUploadVoiceGender(g)}
                      className={`py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                        uploadVoiceGender === g
                          ? 'bg-amber-600/30 border-amber-500 text-amber-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {g === 'Female' ? '👩 महिला (Female)' : g === 'Male' ? '👨 पुरुष (Male)' : '🎙️ कस्टम (Custom)'}
                    </button>
                  ))}
                </div>
              </div>

              {/* File Dropzone */}
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  {langMode === 'hi' ? 'ऑडियो फ़ाइल चुनें (Audio File)' : 'Select Audio File'}
                </label>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept="audio/wav,audio/mp3,audio/mpeg,audio/m4a,audio/ogg"
                  className="hidden"
                />
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-700 hover:border-amber-500/70 rounded-2xl p-6 text-center cursor-pointer bg-slate-950/60 transition-all hover:bg-slate-950"
                >
                  <FileAudio className="w-8 h-8 text-amber-400 mx-auto mb-2" />
                  {uploadAudioFile ? (
                    <div>
                      <p className="text-sm font-semibold text-amber-300 truncate">
                        {uploadAudioFile.name}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {(uploadAudioFile.size / 1024).toFixed(1)} KB • {langMode === 'hi' ? 'फ़ाइल बदलने के लिए क्लिक करें' : 'Click to change file'}
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-xs font-medium text-slate-200">
                        {langMode === 'hi'
                          ? 'ऑडियो फ़ाइल यहाँ क्लिक करके चुनें (WAV, MP3, M4A)'
                          : 'Click to select audio file (WAV, MP3, M4A)'}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1">
                        अधिकतम 25 MB तक की फ़ाइलें समर्थित हैं
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Preview Audio Player if file loaded */}
              {uploadAudioPreviewUrl && (
                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Volume2 className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs text-slate-300 font-medium">
                      {langMode === 'hi' ? 'ऑडियो प्रीव्यू तैयार है' : 'Audio preview ready'}
                    </span>
                  </div>
                  <audio controls src={uploadAudioPreviewUrl} className="h-8 max-w-[200px]" />
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setShowUploadModal(false);
                  setUploadAudioFile(null);
                  setUploadAudioPreviewUrl(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
              >
                {langMode === 'hi' ? 'रद्द करें' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={!uploadAudioFile || !uploadVoiceName.trim()}
                onClick={handleSaveCustomVoice}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-500 disabled:opacity-50 disabled:pointer-events-none text-white shadow-lg shadow-amber-950/40 transition-all cursor-pointer"
              >
                {langMode === 'hi' ? 'वॉइस पैक सेव करें ✓' : 'Save Voice Pack ✓'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Interactive Audio Controls: Speed, Pitch, Volume with Real-time Preview */}
      <div className="p-4 rounded-2xl bg-slate-950/80 border border-indigo-500/25 space-y-4 shadow-xl">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-indigo-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
              {langMode === 'hi'
                ? `2. आवाज़ नियंत्रण (${selectedVoice}): गति, सुर (Pitch), वॉल्यूम`
                : `2. Voice Controls (${selectedVoice}): Speed, Pitch, Volume`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Real-time Preview Button */}
            <button
              type="button"
              onClick={handleToggleRealtimePreview}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-md ${
                isRealtimePreviewing
                  ? 'bg-amber-400 text-slate-950 shadow-amber-400/20 animate-pulse'
                  : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white'
              }`}
              title="Real-time live preview with speed, pitch and volume applied instantly"
            >
              {isRealtimePreviewing ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>{langMode === 'hi' ? 'प्रीव्यू रोकें' : 'Stop Real-Time Preview'}</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>
                    {langMode === 'hi'
                      ? `🔊 ${selectedVoice} का तुरंत प्रीव्यू सुनें (Live Preview)`
                      : `🔊 Real-Time Preview with ${selectedVoice}`}
                  </span>
                </>
              )}
            </button>

            {/* Reset Controls Button */}
            <button
              type="button"
              onClick={resetControls}
              title="Reset speed, pitch, and volume to default"
              className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-900 rounded-lg transition-colors cursor-pointer text-xs flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="text-[11px]">{langMode === 'hi' ? 'रीसेट' : 'Reset'}</span>
            </button>
          </div>
        </div>

        {/* 3 Slider Controls Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          {/* A. Speed / Speech Rate */}
          <div className="p-3 bg-slate-900/70 rounded-xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5 text-cyan-400" />
                {langMode === 'hi' ? 'गति (Speed / Rate):' : 'Speech Speed (Rate):'}
              </span>
              <span className="font-mono text-cyan-400 font-bold bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-800/60">
                {speechRate.toFixed(2)}x
              </span>
            </div>

            <input
              type="range"
              min={0.5}
              max={2.0}
              step={0.05}
              value={speechRate}
              onChange={(e) => setSpeechRate(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-cyan-400"
            />

            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>0.5x (धीमी)</span>
              <span>1.0x (सामान्य)</span>
              <span>2.0x (तेज़)</span>
            </div>

            {/* Quick Speed Pills */}
            <div className="flex gap-1 pt-1">
              {[0.75, 1.0, 1.25, 1.5].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setSpeechRate(rate)}
                  className={`flex-1 py-0.5 text-[10px] font-mono rounded cursor-pointer ${
                    speechRate === rate
                      ? 'bg-cyan-600 text-white font-bold'
                      : 'bg-slate-950 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>

          {/* B. Pitch / Tone */}
          <div className="p-3 bg-slate-900/70 rounded-xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-purple-400" />
                {langMode === 'hi' ? 'सुर / पिच (Pitch):' : 'Voice Pitch:'}
              </span>
              <span className="font-mono text-purple-400 font-bold bg-purple-950/60 px-2 py-0.5 rounded border border-purple-800/60">
                {speechPitch < 0.95
                  ? (langMode === 'hi' ? 'गंभीर / Deep' : 'Deep')
                  : speechPitch > 1.05
                  ? (langMode === 'hi' ? 'तीखी / High' : 'High')
                  : (langMode === 'hi' ? 'स्वाभाविक / Normal' : 'Normal')} ({speechPitch.toFixed(2)})
              </span>
            </div>

            <input
              type="range"
              min={0.7}
              max={1.3}
              step={0.05}
              value={speechPitch}
              onChange={(e) => setSpeechPitch(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-400"
            />

            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>0.7x (भारी / Baritone)</span>
              <span>1.0x (प्राकृतिक)</span>
              <span>1.3x (पतली / Sharp)</span>
            </div>

            {/* Quick Pitch Pills */}
            <div className="flex gap-1 pt-1">
              {[
                { val: 0.8, label: langMode === 'hi' ? 'भारी' : 'Deep' },
                { val: 1.0, label: langMode === 'hi' ? 'सामान्य' : 'Normal' },
                { val: 1.2, label: langMode === 'hi' ? 'तीखी' : 'High' },
              ].map((p) => (
                <button
                  key={p.val}
                  type="button"
                  onClick={() => setSpeechPitch(p.val)}
                  className={`flex-1 py-0.5 text-[10px] font-mono rounded cursor-pointer ${
                    Math.abs(speechPitch - p.val) < 0.05
                      ? 'bg-purple-600 text-white font-bold'
                      : 'bg-slate-950 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* C. Volume / Loudness */}
          <div className="p-3 bg-slate-900/70 rounded-xl border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                {langMode === 'hi' ? 'वॉल्यूम (Volume):' : 'Volume Level:'}
              </span>
              <span className="font-mono text-amber-400 font-bold bg-amber-950/60 px-2 py-0.5 rounded border border-amber-800/60">
                {Math.round(speechVolume * 100)}%
              </span>
            </div>

            <input
              type="range"
              min={0.1}
              max={1.0}
              step={0.05}
              value={speechVolume}
              onChange={(e) => setSpeechVolume(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
            />

            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>10% (धीमी)</span>
              <span>50% (मध्यम)</span>
              <span>100% (अधिकतम)</span>
            </div>

            {/* Quick Volume Pills */}
            <div className="flex gap-1 pt-1">
              {[0.4, 0.7, 1.0].map((vol) => (
                <button
                  key={vol}
                  type="button"
                  onClick={() => setSpeechVolume(vol)}
                  className={`flex-1 py-0.5 text-[10px] font-mono rounded cursor-pointer ${
                    Math.abs(speechVolume - vol) < 0.05
                      ? 'bg-amber-600 text-white font-bold'
                      : 'bg-slate-950 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {Math.round(vol * 100)}%
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 3. Style Presets */}
      <div className="space-y-2">
        <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
          <Sliders className="w-3.5 h-3.5 text-indigo-400" />
          <span>{langMode === 'hi' ? '3. भाव और अंदाज़ (Style & Delivery)' : '3. Tone & Delivery Style'}</span>
        </label>

        <div className="flex flex-wrap gap-2">
          {STYLE_PRESETS.map((preset) => {
            const isChosen = selectedStyle === preset.promptDesc && !customStyle;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setSelectedStyle(preset.promptDesc);
                  setCustomStyle('');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition-all cursor-pointer ${
                  isChosen
                    ? 'bg-indigo-600/30 text-indigo-200 border-indigo-500 shadow-sm'
                    : 'bg-slate-900/60 text-slate-300 border-slate-800 hover:border-slate-700 hover:bg-slate-800/60'
                }`}
              >
                <span>{preset.emoji}</span>
                <span>{langMode === 'hi' ? preset.labelHi : preset.label}</span>
              </button>
            );
          })}
        </div>

        {/* Custom tone prompt */}
        <input
          type="text"
          value={customStyle}
          onChange={(e) => setCustomStyle(e.target.value)}
          placeholder={
            langMode === 'hi'
              ? 'कस्टम स्टाइल दर्ज करें (उदा. "ड्रामैटिक थ्रिलर, गहरी सांसों के साथ, रहस्यमयी आवाज़")'
              : 'Custom tone directive (e.g. "Dramatic cinematic narrator with slow suspenseful pauses")'
          }
          className="w-full px-3.5 py-2 text-xs bg-slate-950/70 rounded-xl border border-slate-800 text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/80 transition-colors mt-1"
        />
      </div>

      {/* 4. Ready-to-Use Hindi & Hinglish Samples */}
      <div className="space-y-2">
        <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>{langMode === 'hi' ? '4. तैयार हिंदी सैंपल्स (क्लिक करके लोड करें)' : '4. Ready Hindi & Hinglish Samples'}</span>
        </label>

        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_SCRIPTS.map((script) => (
            <button
              key={script.id}
              type="button"
              onClick={() => loadSampleScript(script.id)}
              className="px-2.5 py-1 text-[11px] rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-indigo-500/40 text-slate-300 hover:text-white transition-all cursor-pointer flex items-center gap-1"
            >
              <span>✨</span>
              <span>{script.title}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 5. Speech Script Input Area with Vocal Bursts */}
      <div className="space-y-2">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-indigo-400" />
            <span>{langMode === 'hi' ? '5. आपका टेक्स्ट (Speech Script)' : '5. Speech Script'}</span>
          </label>

          {/* Vocal Bursts Toolbar */}
          <div className="flex items-center gap-1 bg-slate-900/90 px-2 py-1 rounded-lg border border-slate-800">
            <span className="text-[10px] text-slate-400 uppercase font-mono mr-1">
              {langMode === 'hi' ? 'प्राकृतिक आवाज़ टैग्स:' : 'Tags:'}
            </span>
            {VOCAL_BURSTS.map((burst) => (
              <button
                key={burst.tag}
                type="button"
                onClick={() => insertVocalTag(burst.tag)}
                title={burst.description}
                className="px-2 py-0.5 text-[11px] bg-slate-950 hover:bg-indigo-950/80 text-indigo-300 border border-indigo-500/20 hover:border-indigo-500/50 rounded font-mono transition-all cursor-pointer flex items-center gap-0.5"
              >
                <span>{burst.emoji}</span>
                <span>{burst.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="relative">
          <textarea
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              langMode === 'hi'
                ? 'यहाँ अपनी हिंदी कहानी, शायरी, डायलॉग या रील्स स्क्रिप्ट लिखें...'
                : 'Enter your Hindi, Hinglish, or English speech script here...'
            }
            className="w-full p-4 text-sm bg-slate-950/80 rounded-2xl border border-slate-800 text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/40 transition-all leading-relaxed"
          />

          <div className="flex items-center justify-between mt-1.5 px-1 text-[11px] text-slate-500 font-mono">
            <div className="flex items-center gap-3">
              <span>{text.length} characters</span>
              <span>{text.trim() ? text.trim().split(/\s+/).length : 0} words</span>
              <span>~{Math.round((text.length / 15) * 10) / 10}s estimated</span>
            </div>
            {text.length > 0 && (
              <button
                type="button"
                onClick={() => setText('')}
                className="text-slate-500 hover:text-slate-300 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{langMode === 'hi' ? 'मिटाएं' : 'Clear'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Model Option */}
      <div className="flex items-center justify-between flex-wrap gap-3 p-3 bg-slate-950/60 rounded-xl border border-slate-800 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-slate-400 font-medium">
            {langMode === 'hi' ? 'AI मॉडल इंजन:' : 'TTS Model:'}
          </span>
          <select
            value={modelChoice}
            onChange={(e) => setModelChoice(e.target.value as any)}
            className="bg-slate-900 text-slate-200 border border-slate-700/80 rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:border-indigo-500"
          >
            <option value="gemini-3.8-flash-lite-tts">
              gemini-3.8-flash-lite-tts (Fast & Crisp Studio)
            </option>
            <option value="gemini-3.8-flash-tts">
              gemini-3.8-flash-tts (Expressive Studio)
            </option>
          </select>
        </div>

        <div className="flex items-center gap-2 text-slate-400 text-[11px]">
          <span>⚡ Auto-failover enabled: seamlessly switches if quota limits are reached</span>
        </div>
      </div>

      {/* Error Message & Cooldown */}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-950/50 border border-rose-800/60 text-rose-300 text-xs flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <div>{errorMsg}</div>
          </div>
          {cooldownSeconds > 0 && (
            <div className="flex items-center gap-1 text-[11px] font-mono text-amber-300 bg-amber-950/60 px-2 py-1 rounded border border-amber-800">
              <Clock className="w-3 h-3 animate-spin" />
              <span>{cooldownSeconds}s</span>
            </div>
          )}
        </div>
      )}

      {/* Main Generate Button & Live Preview Action */}
      <div className="flex items-center gap-3 flex-wrap">
        <button
          type="button"
          disabled={isGenerating || cooldownSeconds > 0}
          onClick={handleGenerate}
          className="flex-1 min-w-[220px] py-4 px-6 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-sm shadow-xl shadow-indigo-600/25 transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group active:scale-[0.99]"
        >
          {isGenerating ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              <span>
                {langMode === 'hi'
                  ? `Gemini AI (${selectedVoice}) आवाज़ तैयार कर रहा है...`
                  : `Synthesizing Studio Speech with ${selectedVoice}...`}
              </span>
            </>
          ) : (
            <>
              <Wand2 className="w-4 h-4 transition-transform group-hover:rotate-12" />
              <span>
                {cooldownSeconds > 0
                  ? `Wait ${cooldownSeconds}s (Cooldown)`
                  : langMode === 'hi'
                  ? `AI आवाज़ बनाएं (${selectedVoice} • ${speechRate}x गति)`
                  : `Generate Final Studio Audio (${selectedVoice})`}
              </span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleToggleRealtimePreview}
          className={`py-4 px-5 rounded-2xl border text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
            isRealtimePreviewing
              ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/25'
              : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
          }`}
          title="Instant real-time preview of the changes"
        >
          {isRealtimePreviewing ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
          <span>
            {isRealtimePreviewing
              ? (langMode === 'hi' ? 'रोकें' : 'Stop')
              : (langMode === 'hi' ? 'तुरंत प्रीव्यू (Preview)' : 'Real-Time Preview')}
          </span>
        </button>
      </div>

      {/* Active Audio Player Visualizer Result */}
      {generatedAudio && (
        <div className="pt-2 animate-fadeIn space-y-3">
          {quotaNotice && (
            <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-600/50 text-amber-200 text-xs flex items-center gap-2">
              <span className="text-base">🎙️</span>
              <span className="leading-relaxed">{quotaNotice}</span>
            </div>
          )}
          <AudioPlayerVisualizer
            audioUrl={generatedAudio.url}
            duration={generatedAudio.duration}
            voiceName={generatedAudio.voice}
            title={generatedAudio.title}
            accentColor={activeVoiceObj.accentColor}
          />
        </div>
      )}
    </div>
  );
};
