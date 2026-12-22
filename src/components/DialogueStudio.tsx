import React, { useState } from 'react';
import { VOICES, DIALOGUE_TEMPLATES, VOCAL_BURSTS } from '../data/voices';
import { VoiceName, DialogueTurn, GenerationHistoryItem } from '../types/tts';
import { AudioPlayerVisualizer } from './AudioPlayerVisualizer';
import {
  Users,
  Plus,
  Trash2,
  Sparkles,
  Wand2,
  AlertCircle,
  MessageSquare,
  ArrowRightLeft
} from 'lucide-react';

interface DialogueStudioProps {
  onGenerated: (item: GenerationHistoryItem) => void;
  langMode: 'hi' | 'en';
}

export const DialogueStudio: React.FC<DialogueStudioProps> = ({
  onGenerated,
  langMode,
}) => {
  const [speaker1, setSpeaker1] = useState<{ name: string; voice: VoiceName; style: string }>({
    name: 'अनामिका (Anchor 1)',
    voice: 'Kore',
    style: 'Crisp, professional female news anchor',
  });

  const [speaker2, setSpeaker2] = useState<{ name: string; voice: VoiceName; style: string }>({
    name: 'विकास (Anchor 2)',
    voice: 'Puck',
    style: 'Fast-paced, authoritative male studio co-anchor',
  });

  const [turns, setTurns] = useState<DialogueTurn[]>(
    DIALOGUE_TEMPLATES[0].turns.map((t) => ({ ...t }))
  );

  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [generatedAudio, setGeneratedAudio] = useState<{
    url: string;
    duration: number;
    title: string;
  } | null>(null);

  const loadTemplate = (idx: number) => {
    const tmpl = DIALOGUE_TEMPLATES[idx];
    if (tmpl) {
      setSpeaker1({
        name: tmpl.speaker1.name,
        voice: tmpl.speaker1.voice as VoiceName,
        style: tmpl.speaker1.style,
      });
      setSpeaker2({
        name: tmpl.speaker2.name,
        voice: tmpl.speaker2.voice as VoiceName,
        style: tmpl.speaker2.style,
      });
      setTurns(tmpl.turns.map((t) => ({ ...t })));
    }
  };

  const addTurn = (defaultSpeaker: string = speaker1.name) => {
    const newId = `turn-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;
    setTurns((prev) => [
      ...prev,
      {
        id: newId,
        speaker: defaultSpeaker,
        text: '',
      },
    ]);
  };

  const removeTurn = (id: string) => {
    if (turns.length <= 1) return;
    setTurns((prev) => prev.filter((t) => t.id !== id));
  };

  const updateTurnText = (id: string, text: string) => {
    setTurns((prev) =>
      prev.map((t) => (t.id === id ? { ...t, text } : t))
    );
  };

  const toggleSpeaker = (id: string) => {
    setTurns((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          const nextSpeaker =
            t.speaker.toLowerCase() === speaker1.name.toLowerCase()
              ? speaker2.name
              : speaker1.name;
          return { ...t, speaker: nextSpeaker };
        }
        return t;
      })
    );
  };

  const insertBurstInTurn = (id: string, tag: string) => {
    setTurns((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, text: t.text + ` ${tag} ` } : t
      )
    );
  };

  const handleGenerateDialogue = async () => {
    // Validate
    const validTurns = turns.filter((t) => t.text.trim().length > 0);
    if (validTurns.length === 0) {
      setErrorMsg(
        langMode === 'hi'
          ? 'कृपया बातचीत (डायलॉग) के कुछ वाक्य दर्ज करें।'
          : 'Please enter dialogue turns with text.'
      );
      return;
    }

    setIsGenerating(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/tts/dialogue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          turns: validTurns,
          speaker1Name: speaker1.name,
          speaker1Voice: speaker1.voice,
          speaker1Style: speaker1.style,
          speaker2Name: speaker2.name,
          speaker2Voice: speaker2.voice,
          speaker2Style: speaker2.style,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to synthesize multi-speaker dialogue.');
      }

      const historyItem: GenerationHistoryItem = {
        id: `dlg-${Date.now()}`,
        timestamp: Date.now(),
        text: validTurns.map((t) => `${t.speaker}: ${t.text}`).join('\n'),
        voiceName: `${speaker1.name} (${speaker1.voice}) & ${speaker2.name} (${speaker2.voice})`,
        audioUrl: data.audioUrl,
        duration: data.duration,
        model: 'gemini-3.8-flash-tts',
        style: 'Dual-speaker conversational dialogue',
        type: 'dialogue',
        dialogueSpeakers: [
          { name: speaker1.name, voice: speaker1.voice },
          { name: speaker2.name, voice: speaker2.voice },
        ],
        turns: validTurns,
      };

      setGeneratedAudio({
        url: data.audioUrl,
        duration: data.duration,
        title: `Dialogue: ${speaker1.name} & ${speaker2.name} (${validTurns.length} turns)`,
      });

      onGenerated(historyItem);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Error generating multi-speaker dialogue.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Intro Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-400" />
            {langMode === 'hi'
              ? 'मल्टी-स्पीकर डायलॉग और पोडकास्ट स्टूडियो'
              : 'Dual-Speaker Dialogue & Podcast Studio'}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {langMode === 'hi'
              ? 'Gemini 3.8 Flash TTS के साथ 2 किरदारों की जीवंत बातचीत, बैकचैनल्स और लाफ्टर'
              : 'Create authentic conversations between 2 distinct AI speakers with backchanneling and natural laughter'}
          </p>
        </div>

        {/* Template Loaders */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-500 font-mono">
            {langMode === 'hi' ? 'टेम्प्लेट्स:' : 'Templates:'}
          </span>
          {DIALOGUE_TEMPLATES.map((tmpl, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => loadTemplate(idx)}
              className="px-2.5 py-1 text-xs rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-indigo-500/50 text-slate-300 font-medium transition-colors cursor-pointer flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3 text-amber-400" />
              <span>{tmpl.title.split('(')[0]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Speaker Configuration Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Speaker 1 */}
        <div className="p-4 rounded-xl bg-slate-950/70 border border-rose-500/30 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-rose-500"></div>
              <span className="text-xs font-bold text-rose-400 uppercase tracking-wider">
                {langMode === 'hi' ? 'स्पीकर 1' : 'Speaker 1'}
              </span>
            </div>
            <span className="text-[11px] text-slate-500 font-mono">Role A</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] text-slate-400 font-medium block mb-1">
                {langMode === 'hi' ? 'नाम:' : 'Name:'}
              </label>
              <input
                type="text"
                value={speaker1.name}
                onChange={(e) => setSpeaker1({ ...speaker1, name: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-900 rounded-lg border border-slate-700 text-slate-100"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 font-medium block mb-1">
                {langMode === 'hi' ? 'आवाज़:' : 'Voice Persona:'}
              </label>
              <select
                value={speaker1.voice}
                onChange={(e) => setSpeaker1({ ...speaker1, voice: e.target.value as VoiceName })}
                className="w-full px-2 py-1.5 text-xs bg-slate-900 rounded-lg border border-slate-700 text-slate-100"
              >
                {VOICES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.gender})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-[11px] text-slate-400 font-medium block mb-1">
              {langMode === 'hi' ? 'डिलीवरी स्टाइल:' : 'Delivery Persona/Style:'}
            </label>
            <input
              type="text"
              value={speaker1.style}
              onChange={(e) => setSpeaker1({ ...speaker1, style: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs bg-slate-900 rounded-lg border border-slate-700 text-slate-100"
            />
          </div>
        </div>

        {/* Speaker 2 */}
        <div className="p-4 rounded-xl bg-slate-950/70 border border-blue-500/30 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-blue-500"></div>
              <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">
                {langMode === 'hi' ? 'स्पीकर 2' : 'Speaker 2'}
              </span>
            </div>
            <span className="text-[11px] text-slate-500 font-mono">Role B</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] text-slate-400 font-medium block mb-1">
                {langMode === 'hi' ? 'नाम:' : 'Name:'}
              </label>
              <input
                type="text"
                value={speaker2.name}
                onChange={(e) => setSpeaker2({ ...speaker2, name: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-slate-900 rounded-lg border border-slate-700 text-slate-100"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 font-medium block mb-1">
                {langMode === 'hi' ? 'आवाज़:' : 'Voice Persona:'}
              </label>
              <select
                value={speaker2.voice}
                onChange={(e) => setSpeaker2({ ...speaker2, voice: e.target.value as VoiceName })}
                className="w-full px-2 py-1.5 text-xs bg-slate-900 rounded-lg border border-slate-700 text-slate-100"
              >
                {VOICES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.gender})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-[11px] text-slate-400 font-medium block mb-1">
              {langMode === 'hi' ? 'डिलीवरी स्टाइल:' : 'Delivery Persona/Style:'}
            </label>
            <input
              type="text"
              value={speaker2.style}
              onChange={(e) => setSpeaker2({ ...speaker2, style: e.target.value })}
              className="w-full px-2.5 py-1.5 text-xs bg-slate-900 rounded-lg border border-slate-700 text-slate-100"
            />
          </div>
        </div>
      </div>

      {/* Dialogue Turn-by-Turn Editor */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
            {langMode === 'hi' ? 'बातचीत के वाक्य (Dialogue Turns)' : 'Conversation Turns'}
          </label>
          <span className="text-[11px] text-slate-500 font-mono">
            {turns.length} {turns.length === 1 ? 'Turn' : 'Turns'}
          </span>
        </div>

        <div className="space-y-3">
          {turns.map((turn, index) => {
            const isSpeaker1 = turn.speaker.toLowerCase() === speaker1.name.toLowerCase();
            return (
              <div
                key={turn.id}
                className={`p-3.5 rounded-xl border transition-all ${
                  isSpeaker1
                    ? 'bg-rose-950/20 border-rose-500/30'
                    : 'bg-blue-950/20 border-blue-500/30'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleSpeaker(turn.id)}
                      className={`text-xs font-bold px-2.5 py-1 rounded-md border flex items-center gap-1.5 transition-colors cursor-pointer ${
                        isSpeaker1
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                          : 'bg-blue-500/20 text-blue-300 border-blue-500/40'
                      }`}
                    >
                      <ArrowRightLeft className="w-3 h-3" />
                      <span>{isSpeaker1 ? speaker1.name : speaker2.name}</span>
                    </button>
                    <span className="text-[11px] text-slate-400 font-mono">
                      #{index + 1}
                    </span>
                  </div>

                  {/* Vocal Burst Chips for this turn */}
                  <div className="flex items-center gap-1">
                    {VOCAL_BURSTS.map((burst) => (
                      <button
                        key={burst.tag}
                        type="button"
                        onClick={() => insertBurstInTurn(turn.id, burst.tag)}
                        title={burst.description}
                        className="px-1.5 py-0.5 text-[10px] bg-slate-900 hover:bg-slate-800 text-slate-300 rounded border border-slate-800 cursor-pointer"
                      >
                        {burst.emoji} {burst.label}
                      </button>
                    ))}

                    {turns.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeTurn(turn.id)}
                        className="p-1 text-slate-500 hover:text-rose-400 hover:bg-rose-950/40 rounded transition-colors ml-1 cursor-pointer"
                        title="Delete Turn"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={turn.text}
                  onChange={(e) => updateTurnText(turn.id, e.target.value)}
                  placeholder={
                    isSpeaker1
                      ? `${speaker1.name} kya bolegi...`
                      : `${speaker2.name} kya bolega...`
                  }
                  className="w-full p-2.5 text-xs bg-slate-950/80 rounded-lg border border-slate-800 text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/70"
                />
              </div>
            );
          })}
        </div>

        {/* Add turn button */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => addTurn(speaker1.name)}
            className="flex-1 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-dashed border-rose-500/40 text-rose-300 text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ {speaker1.name} की लाइन जोड़ें</span>
          </button>
          <button
            type="button"
            onClick={() => addTurn(speaker2.name)}
            className="flex-1 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-dashed border-blue-500/40 text-blue-300 text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ {speaker2.name} की लाइन जोड़ें</span>
          </button>
        </div>
      </div>

      {/* Error Banner */}
      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-950/50 border border-rose-800/60 text-rose-300 text-xs flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <div className="flex-1">{errorMsg}</div>
        </div>
      )}

      {/* Action Button */}
      <button
        type="button"
        disabled={isGenerating}
        onClick={handleGenerateDialogue}
        className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500 text-white font-semibold text-sm shadow-xl shadow-indigo-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group active:scale-[0.99]"
      >
        {isGenerating ? (
          <>
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
            <span>
              {langMode === 'hi'
                ? 'डायलॉग सिंथेसाइज़ हो रहा है (Gemini 3.8 Flash TTS)...'
                : 'Synthesizing Multi-Speaker Conversation...'}
            </span>
          </>
        ) : (
          <>
            <Wand2 className="w-4 h-4 transition-transform group-hover:rotate-12" />
            <span>
              {langMode === 'hi'
                ? `पूरा डायलॉग बनाएं (${speaker1.name} & ${speaker2.name})`
                : `Generate Multi-Speaker Audio (${speaker1.name} & ${speaker2.name})`}
            </span>
          </>
        )}
      </button>

      {/* Result Player */}
      {generatedAudio && (
        <div className="pt-2 animate-fadeIn">
          <AudioPlayerVisualizer
            audioUrl={generatedAudio.url}
            duration={generatedAudio.duration}
            voiceName="Dual-Speaker Studio"
            title={generatedAudio.title}
            accentColor="#a855f7"
          />
        </div>
      )}
    </div>
  );
};
