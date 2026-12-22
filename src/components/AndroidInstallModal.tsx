import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  Smartphone,
  Download,
  Copy,
  Check,
  X,
  ExternalLink,
  Sparkles,
  Share2,
  CheckCircle2,
  Layers,
  ArrowRight
} from 'lucide-react';

interface AndroidInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  langMode: 'hi' | 'en';
}

export const AndroidInstallModal: React.FC<AndroidInstallModalProps> = ({
  isOpen,
  onClose,
  langMode,
}) => {
  const { isInstallable, install, isInstalled } = usePWAInstall();
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';
  const pwaBuilderUrl = `https://www.pwabuilder.com/reportcard?site=${encodeURIComponent(currentUrl)}`;

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(currentUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleInstallClick = async () => {
    const success = await install();
    if (success) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-lg rounded-3xl bg-slate-900 border border-indigo-500/30 p-6 shadow-2xl text-slate-100 space-y-5 max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 via-teal-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-emerald-500/25 border border-emerald-400/30">
            <Smartphone className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
              <span>{langMode === 'hi' ? 'एंड्रॉइड ऐप (Android APK / App)' : 'Android App & APK Installation'}</span>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                Ready
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {langMode === 'hi'
                ? 'Vaani AI को अपने एंड्रॉइड फोन पर सीधे इंस्टॉल करें'
                : 'Install Vaani AI as a standalone app on your Android smartphone'}
            </p>
          </div>
        </div>

        {/* Instant 1-Click Install Button if browser supports it */}
        {isInstallable && !isInstalled && (
          <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/60 to-indigo-950/60 border border-emerald-500/40 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                {langMode === 'hi' ? '1-क्लिक सीधा इंस्टॉलेशन उपलब्ध है' : '1-Click Direct Install Ready'}
              </span>
            </div>
            <p className="text-xs text-slate-300">
              {langMode === 'hi'
                ? 'नीचे दिए गए बटन पर टैप करें। एंड्रॉइड स्वचालित रूप से एक नेटिव WebAPK ऐप बनाकर आपकी होमस्क्रीन पर जोड़ देगा।'
                : 'Tap the button below. Android will generate a native WebAPK app with launcher icon.'}
            </p>
            <button
              onClick={handleInstallClick}
              className="w-full py-3 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{langMode === 'hi' ? 'अभी फोन में इंस्टॉल करें (Install App)' : 'Install On Android Now'}</span>
            </button>
          </div>
        )}

        {/* Step-by-Step Android Installation Guide */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-indigo-400" />
            <span>
              {langMode === 'hi'
                ? 'एंड्रॉइड फोन पर इंस्टॉल करने के 2 आसान तरीके:'
                : '2 Easy Ways to Install on Android:'}
            </span>
          </h4>

          {/* Option 1: Chrome / Browser WebAPK Install */}
          <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-indigo-300">
              <span>{langMode === 'hi' ? 'तरीका 1: मोबाइल क्रोम (Google WebAPK)' : 'Method 1: Android Chrome WebAPK (Recommended)'}</span>
              <span className="text-[10px] text-emerald-400 bg-emerald-950/50 px-2 py-0.5 rounded-full border border-emerald-800">
                {langMode === 'hi' ? 'सबसे तेज़' : 'Fastest'}
              </span>
            </div>
            <ol className="text-xs text-slate-300 space-y-1.5 list-decimal list-inside leading-relaxed">
              <li>
                {langMode === 'hi'
                  ? 'अपने फोन के Chrome ब्राउज़र में इस लिंक को खोलें।'
                  : 'Open this link in your Android Chrome browser.'}
              </li>
              <li>
                {langMode === 'hi'
                  ? 'ऊपर दाईं ओर 3-डॉट्स (⋮) मेन्यू पर क्लिक करें।'
                  : 'Tap the 3-dots (⋮) menu in top right.'}
              </li>
              <li>
                {langMode === 'hi'
                  ? '<strong>"ऐप इंस्टॉल करें" (Install app)</strong> या <strong>"होम स्क्रीन पर जोड़ें"</strong> पर टैप करें।'
                  : 'Tap <strong>"Install app"</strong> or <strong>"Add to Home screen"</strong>.'}
              </li>
              <li>
                {langMode === 'hi'
                  ? 'Google का WebAPK सर्विस अपने आप आपके फोन में एक नेटिव एंड्रॉइड ऐप जोड़ देगा!'
                  : 'Android builds a native WebAPK app on your device with full offline capability!'}
              </li>
            </ol>
          </div>

          {/* Option 2: Build / Download Standalone Signed .APK file */}
          <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-purple-300">
              <span>{langMode === 'hi' ? 'तरीका 2: स्टैंडअलोन .APK फ़ाइल बनाएं (PWABuilder)' : 'Method 2: Export Signed .APK File (PWABuilder)'}</span>
              <span className="text-[10px] text-purple-400 bg-purple-950/50 px-2 py-0.5 rounded-full border border-purple-800">
                Standalone APK
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {langMode === 'hi'
                ? 'यदि आप दोस्तों को भेजने के लिए अलग से .apk पैकेज फ़ाइल डाउनलोड करना चाहते हैं, तो Microsoft व Google द्वारा समर्थित PWABuilder टूल से 1 क्लिक में डाउनलोड कर सकते हैं:'
                : 'If you want a standalone .apk package file to distribute, you can generate it via PWABuilder (Google Trusted Web Activity):'}
            </p>

            <a
              href={pwaBuilderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-md transition-colors cursor-pointer"
            >
              <span>{langMode === 'hi' ? 'PWABuilder से APK डाउनलोड करें' : 'Generate Signed APK on PWABuilder'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Copy App Link Box */}
        <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
          <label className="text-[11px] font-semibold text-slate-400 block">
            {langMode === 'hi' ? 'ऐप का लिंक (फोन पर शेयर करने के लिए):' : 'App URL (Share to phone):'}
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={currentUrl}
              className="w-full px-3 py-1.5 text-xs bg-slate-900 border border-slate-700 rounded-xl text-slate-300 font-mono select-all focus:outline-none"
            />
            <button
              onClick={handleCopyUrl}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? (langMode === 'hi' ? 'कॉपी हो गया!' : 'Copied!') : (langMode === 'hi' ? 'कॉपी' : 'Copy')}</span>
            </button>
          </div>
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors cursor-pointer"
        >
          {langMode === 'hi' ? 'समझ गया / बंद करें' : 'Close'}
        </button>
      </div>
    </div>
  );
};
