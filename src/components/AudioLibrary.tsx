import React, { useState } from 'react';
import { GenerationHistoryItem } from '../types/tts';
import { AudioPlayerVisualizer } from './AudioPlayerVisualizer';
import {
  Music,
  Trash2,
  Download,
  Play,
  RotateCcw,
  Sparkles,
  Calendar,
  Volume2
} from 'lucide-react';

interface AudioLibraryProps {
  history: GenerationHistoryItem[];
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onLoadIntoStudio: (text: string) => void;
  langMode: 'hi' | 'en';
}

export const AudioLibrary: React.FC<AudioLibraryProps> = ({
  history,
  onDelete,
  onClearAll,
  onLoadIntoStudio,
  langMode,
}) => {
  const [filter, setFilter] = useState<'all' | 'single' | 'dialogue'>('all');
  const [activePlayId, setActivePlayId] = useState<string | null>(
    history.length > 0 ? history[0].id : null
  );

  const filteredHistory = history.filter((item) => {
    if (filter === 'single') return item.type === 'single';
    if (filter === 'dialogue') return item.type === 'dialogue';
    return true;
  });

  const activeItem = history.find((h) => h.id === activePlayId);

  const formatDate = (timestamp: number) => {
    const d = new Date(timestamp);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' • ' + d.toLocaleDateString();
  };

  const handleDownload = (audioUrl: string, voiceName: string) => {
    const link = document.createElement('a');
    link.href = audioUrl;
    link.download = `vaani-${voiceName.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}.wav`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
            <Music className="w-5 h-5 text-indigo-400" />
            {langMode === 'hi' ? 'ऑडियो लाइब्रेरी और इतिहास' : 'Audio Library & History'}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {langMode === 'hi'
              ? 'आपके बनाए गए सभी ऑडियो क्लिप्स यहाँ सुरक्षित हैं'
              : 'All your generated speech clips, downloadable in studio-grade 24kHz WAV'}
          </p>
        </div>

        {/* Filter Pills & Clear */}
        <div className="flex items-center gap-2">
          <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                filter === 'all' ? 'bg-indigo-600 text-white font-medium' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {langMode === 'hi' ? 'सभी' : 'All'} ({history.length})
            </button>
            <button
              onClick={() => setFilter('single')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                filter === 'single' ? 'bg-indigo-600 text-white font-medium' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {langMode === 'hi' ? 'सिंगल वॉइस' : 'Single'}
            </button>
            <button
              onClick={() => setFilter('dialogue')}
              className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                filter === 'dialogue' ? 'bg-indigo-600 text-white font-medium' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {langMode === 'hi' ? 'डायलॉग्स' : 'Dialogue'}
            </button>
          </div>

          {history.length > 0 && (
            <button
              onClick={onClearAll}
              className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-900 rounded-lg transition-colors text-xs flex items-center gap-1 cursor-pointer"
              title="Clear all saved history"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Active Featured Audio Player */}
      {activeItem && (
        <div className="animate-fadeIn">
          <AudioPlayerVisualizer
            audioUrl={activeItem.audioUrl}
            duration={activeItem.duration}
            voiceName={activeItem.voiceName}
            title={activeItem.text.slice(0, 50) + '...'}
          />
        </div>
      )}

      {/* List of Clips */}
      {filteredHistory.length === 0 ? (
        <div className="text-center py-16 px-4 bg-slate-950/40 rounded-2xl border border-dashed border-slate-800 space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center mx-auto text-slate-500">
            <Volume2 className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-semibold text-slate-300">
            {langMode === 'hi' ? 'अभी कोई ऑडियो नहीं है' : 'No generated clips yet'}
          </h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {langMode === 'hi'
              ? 'पहले टैब में जाकर कोई भी वाक्य लिखें और "AI आवाज़ बनाएं" पर क्लिक करें!'
              : 'Head over to Voice Studio, write your script, and hit Generate to see your studio tracks here!'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredHistory.map((item) => {
            const isPlayingThis = activePlayId === item.id;
            return (
              <div
                key={item.id}
                className={`p-4 rounded-xl border transition-all flex flex-col justify-between ${
                  isPlayingThis
                    ? 'bg-slate-900/90 border-indigo-500 shadow-md shadow-indigo-500/10'
                    : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 font-medium">
                      {item.voiceName}
                    </span>
                    <span className="text-[10px] text-slate-500 flex items-center gap-1 font-mono">
                      <Calendar className="w-3 h-3" />
                      {formatDate(item.timestamp)}
                    </span>
                  </div>

                  <p className="text-xs text-slate-200 line-clamp-3 leading-relaxed mb-3">
                    "{item.text}"
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-800/60">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setActivePlayId(item.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                        isPlayingThis
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700'
                      }`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{isPlayingThis ? (langMode === 'hi' ? 'सक्रिय' : 'Active') : (langMode === 'hi' ? 'प्ले करें' : 'Play')}</span>
                    </button>

                    <button
                      onClick={() => onLoadIntoStudio(item.text)}
                      title="Load this script back into the studio editor"
                      className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer text-xs"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleDownload(item.audioUrl, item.voiceName)}
                      className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                      title="Download .WAV"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onDelete(item.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                      title="Delete clip"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
