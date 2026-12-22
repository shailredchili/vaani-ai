/**
 * Browser SpeechSynthesis preview helper with rate, pitch, volume control
 */
export function playBrowserTtsPreview(
  text: string,
  gender: 'Female' | 'Male' | 'Neutral' = 'Female',
  options?: {
    rate?: number;
    pitch?: number;
    volume?: number;
  },
  onEnd?: () => void
): () => void {
  if (!('speechSynthesis' in window)) {
    console.warn('SpeechSynthesis is not supported in this browser.');
    if (onEnd) onEnd();
    return () => {};
  }

  // Cancel any ongoing speech
  window.speechSynthesis.cancel();

  // Strip audio burst tags like <breath>, |mhm| for clean browser TTS
  const cleanText = text
    .replace(/<[^>]+>/g, '')
    .replace(/\|[^|]+\|/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleanText) {
    if (onEnd) onEnd();
    return () => {};
  }

  const utterance = new SpeechSynthesisUtterance(cleanText);

  // Try to find a matching voice (Hindi or English matching gender)
  const voices = window.speechSynthesis.getVoices();
  const isHindi = /[\u0900-\u097F]/.test(cleanText);

  let matchedVoice = voices.find(
    (v) => (isHindi ? v.lang.startsWith('hi') : v.lang.startsWith('en')) &&
           (gender === 'Female' ? /female|woman|girl|zira|samantha/i.test(v.name) : /male|man|david|guy/i.test(v.name))
  );

  if (!matchedVoice && isHindi) {
    matchedVoice = voices.find((v) => v.lang.startsWith('hi'));
  }
  if (!matchedVoice) {
    matchedVoice = voices.find((v) => v.lang.startsWith('en'));
  }

  if (matchedVoice) {
    utterance.voice = matchedVoice;
  }

  // Apply user controls
  utterance.rate = options?.rate ?? 1.0;
  
  // Natural base pitch offset combined with user pitch slider
  const basePitch = gender === 'Female' ? 1.05 : 0.95;
  const userPitchMultiplier = options?.pitch ?? 1.0;
  utterance.pitch = Math.max(0.5, Math.min(2.0, basePitch * userPitchMultiplier));

  utterance.volume = options?.volume ?? 1.0;

  utterance.onend = () => {
    if (onEnd) onEnd();
  };

  utterance.onerror = (e) => {
    console.warn('Browser TTS error:', e);
    if (onEnd) onEnd();
  };

  window.speechSynthesis.speak(utterance);

  return () => {
    window.speechSynthesis.cancel();
  };
}
