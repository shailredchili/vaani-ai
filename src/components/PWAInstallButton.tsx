import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { AndroidInstallModal } from './AndroidInstallModal';
import { Smartphone, Download, Check } from 'lucide-react';

interface PWAInstallButtonProps {
  langMode: 'hi' | 'en';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ langMode }) => {
  const { isInstalled, isInstallable, install } = usePWAInstall();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (!ok) {
        setIsModalOpen(true);
      }
    } else {
      setIsModalOpen(true);
    }
  };

  if (isInstalled) {
    return (
      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-950/40 border border-emerald-800/60 text-emerald-400 text-xs font-semibold">
        <Check className="w-3.5 h-3.5 text-emerald-400" />
        <span>{langMode === 'hi' ? 'ऐप इंस्टॉल है' : 'App Installed'}</span>
      </div>
    );
  }

  return (
    <>
      <button
        onClick={handleClick}
        className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 hover:from-emerald-500 hover:to-indigo-500 text-white font-bold text-xs shadow-md shadow-emerald-500/20 transition-all cursor-pointer transform active:scale-95"
        title="Install Android App or Download APK"
      >
        <Smartphone className="w-4 h-4 text-emerald-200" />
        <span>{langMode === 'hi' ? 'एंड्रॉइड ऐप / APK' : 'Install Android App'}</span>
      </button>

      <AndroidInstallModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        langMode={langMode}
      />
    </>
  );
};
