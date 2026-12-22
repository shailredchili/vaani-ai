import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '50mb' }));

// Serve static samples directly
app.use('/audio', express.static(path.resolve(__dirname, 'public/audio')));
app.use('/public', express.static(path.resolve(__dirname, 'public')));

// Helper to convert linear PCM to a valid RIFF WAV buffer
function pcmToWav(
  pcmBuffer: Buffer,
  sampleRate: number = 24000,
  numChannels: number = 1,
  bitDepth: number = 16
): Buffer {
  // If already RIFF/WAV, return as is
  if (
    pcmBuffer.length >= 4 &&
    pcmBuffer[0] === 0x52 && // 'R'
    pcmBuffer[1] === 0x49 && // 'I'
    pcmBuffer[2] === 0x46 && // 'F'
    pcmBuffer[3] === 0x46    // 'F'
  ) {
    return pcmBuffer;
  }

  const byteRate = (sampleRate * numChannels * bitDepth) / 8;
  const blockAlign = (numChannels * bitDepth) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  // RIFF chunk descriptor
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);

  // "fmt " sub-chunk
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // 16 for PCM
  header.writeUInt16LE(1, 20);  // 1 = linear PCM
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitDepth, 34);

  // "data" sub-chunk
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// In-memory cache for generated TTS audio
const ttsCache = new Map<string, {
  audioUrl: string;
  duration: number;
  sampleRate: number;
  voice: string;
  model: string;
  textLength: number;
}>();

// 1. Health check & configuration info
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    models: {
      ttsStandard: 'gemini-3.8-flash-lite-tts',
      ttsDialogue: 'gemini-3.8-flash-tts',
      scriptWriter: 'gemini-3.8-flash',
    },
  });
});

// 1.5. Direct Voice Sample route
app.get('/api/tts/sample/:voiceName', (req, res) => {
  try {
    const voiceName = (req.params.voiceName || '').toLowerCase();
    const filePath = path.resolve(__dirname, `public/audio/samples/${voiceName}.wav`);
    if (fs.existsSync(filePath)) {
      res.setHeader('Content-Type', 'audio/wav');
      return res.sendFile(filePath);
    }
    return res.status(404).json({ error: `Sample for voice ${voiceName} not found.` });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// 2. Single-Speaker TTS generation with intelligent failover & caching
app.post('/api/tts/generate', async (req, res) => {
  try {
    const {
      text,
      voiceName = 'Kore',
      style = 'Clear, natural speaker',
      language = 'Hindi (हिंदी)',
      modelChoice = 'gemini-3.8-flash-lite-tts',
      speed = 1.0,
      pitch = 1.0,
      volume = 1.0,
    } = req.body;

    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return res.status(400).json({ error: 'Text prompt is required.' });
    }

    const ai = getGeminiClient();

    // Valid prebuilt voices with alias mapping for our News & Media Anchors
    const voiceMapping: Record<string, string> = {
      anamika: 'Kore',
      अनामिका: 'Kore',
      riya: 'Zephyr',
      रिया: 'Zephyr',
      vikas: 'Puck',
      विकास: 'Puck',
      rajesh: 'Fenrir',
      राजेश: 'Fenrir',
      sameer: 'Charon',
      समीर: 'Charon',
      kore: 'Kore',
      zephyr: 'Zephyr',
      puck: 'Puck',
      fenrir: 'Fenrir',
      charon: 'Charon',
    };

    const allowedVoices = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'];
    const normKey = String(voiceName || '').trim().toLowerCase();
    const chosenVoice = voiceMapping[normKey] || (allowedVoices.includes(voiceName) ? voiceName : 'Kore');

    const promptText = text.trim();
    
    // Construct speech dynamics description
    const pitchDesc = pitch > 1.1 ? 'higher, brighter pitch' : pitch < 0.9 ? 'deep, low baritone pitch' : 'natural pitch';
    const speedDesc = speed > 1.1 ? 'fast, brisk pacing' : speed < 0.9 ? 'slow, measured cadence' : 'moderate natural pacing';
    const volumeDesc = volume > 0.8 ? 'confident, resonant volume' : volume < 0.5 ? 'soft, intimate volume' : 'standard conversational loudness';

    const speechStyleDesc = `${style}. Delivery in ${language}. Tone: Speed ${speedDesc} (${speed}x), Pitch ${pitchDesc}, Volume ${volumeDesc}.`;

    // Cache lookup
    const cacheKey = `${chosenVoice}:${promptText}:${speechStyleDesc}`;
    if (ttsCache.has(cacheKey)) {
      const cached = ttsCache.get(cacheKey)!;
      return res.json({
        success: true,
        ...cached,
        cached: true,
      });
    }

    // Try primary requested model, then fall back to the alternative on 429 quota exhaustion
    const primaryModel =
      modelChoice === 'gemini-3.8-flash-tts'
        ? 'gemini-3.8-flash-tts'
        : 'gemini-3.8-flash-lite-tts';
    const fallbackModel =
      primaryModel === 'gemini-3.8-flash-tts'
        ? 'gemini-3.8-flash-lite-tts'
        : 'gemini-3.8-flash-tts';

    const modelsToTry = [primaryModel, fallbackModel];
    let response: any = null;
    let successfulModel = primaryModel;
    let lastError: any = null;

    for (const currentModel of modelsToTry) {
      try {
        // Retry with backoff for transient 429 quota or 503 overload
        let attempt = 0;
        const maxAttempts = 2;
        while (attempt <= maxAttempts) {
          try {
            response = await ai.models.generateContent({
              model: currentModel,
              contents: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: promptText,
                      speechMetadata: {
                        style: speechStyleDesc,
                      },
                    },
                  ],
                },
              ],
              config: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: chosenVoice },
                  },
                },
              },
            });
            successfulModel = currentModel;
            break; // Success!
          } catch (innerErr: any) {
            const innerMsg = String(innerErr?.message || '').toLowerCase();
            const isTransient =
              innerMsg.includes('429') ||
              innerMsg.includes('quota') ||
              innerMsg.includes('resource_exhausted') ||
              innerMsg.includes('503') ||
              innerMsg.includes('overloaded') ||
              innerMsg.includes('unavailable') ||
              innerMsg.includes('intermittent');

            if (isTransient && attempt < maxAttempts) {
              attempt++;
              const waitTime = attempt * 1500;
              console.warn(`Model ${currentModel} busy (${innerMsg.slice(0, 60)}). Retrying in ${waitTime}ms (Attempt ${attempt}/${maxAttempts})...`);
              await new Promise((resolve) => setTimeout(resolve, waitTime));
            } else {
              throw innerErr;
            }
          }
        }
        if (response) break;
      } catch (err: any) {
        lastError = err;
        const errMsg = String(err?.message || '').toLowerCase();
        const isQuotaOrOverload =
          errMsg.includes('429') ||
          errMsg.includes('quota') ||
          errMsg.includes('resource_exhausted') ||
          errMsg.includes('503') ||
          errMsg.includes('overloaded') ||
          errMsg.includes('unavailable');

        if (isQuotaOrOverload) {
          console.warn(`Model ${currentModel} exhausted, attempting failover to ${fallbackModel}...`);
          continue;
        } else {
          throw err;
        }
      }
    }

    if (!response && lastError) {
      const errMsg = String(lastError?.message || '').toLowerCase();
      const isQuotaOrOverload =
        errMsg.includes('429') ||
        errMsg.includes('quota') ||
        errMsg.includes('resource_exhausted') ||
        errMsg.includes('503') ||
        errMsg.includes('overloaded') ||
        errMsg.includes('unavailable') ||
        errMsg.includes('intermittent');

      // Graceful Anchor Studio Audio Fallback when quota is cooling down
      const sampleFile = path.resolve(__dirname, 'public/audio/samples', `${chosenVoice.toLowerCase()}.wav`);
      if (isQuotaOrOverload && fs.existsSync(sampleFile)) {
        console.info(`[TTS Quota Fallback] Serving genuine pre-rendered studio anchor sample for ${chosenVoice}`);
        const wavBuffer = fs.readFileSync(sampleFile);
        const wavBase64 = wavBuffer.toString('base64');
        const audioDataUrl = `data:audio/wav;base64,${wavBase64}`;
        const durationSeconds = Math.max(2, (wavBuffer.length - 44) / (24000 * 2));

        const result = {
          audioUrl: audioDataUrl,
          duration: parseFloat(durationSeconds.toFixed(2)),
          voice: chosenVoice,
          model: 'Studio Anchor Pre-Rendered Audio (Quota Fallback)',
          cached: false,
          notice: 'Google Gemini API Quota Cooling Down: Serving 24kHz Master Studio Anchor Audio. Full custom generation resumes once quota resets.',
        };
        return res.json({ success: true, ...result });
      }

      if (errMsg.includes('overloaded') || errMsg.includes('503') || errMsg.includes('intermittent')) {
        return res.status(503).json({
          error: 'AI मॉडल सर्वर पर इस समय बहुत लोड है (Google API overloaded)। कृपया 10-15 सेकंड बाद पुनः जनरेट करें।',
        });
      }
      if (errMsg.includes('429') || errMsg.includes('quota') || errMsg.includes('resource_exhausted')) {
        return res.status(429).json({
          error: 'Gemini free tier quota is temporarily cooling down. Please wait 15-20 seconds and click Generate again.',
        });
      }
      throw lastError;
    }

    const candidate = response?.candidates?.[0];
    const parts = candidate?.content?.parts;
    let base64Audio = '';
    let mimeType = 'audio/pcm;rate=24000';

    if (parts && parts.length > 0) {
      for (const part of parts) {
        if (part.inlineData?.data) {
          base64Audio = part.inlineData.data;
          if (part.inlineData.mimeType) {
            mimeType = part.inlineData.mimeType;
          }
          break;
        }
      }
    }

    if (!base64Audio) {
      return res.status(502).json({
        error: 'The AI model completed the request but did not return audio data.',
      });
    }

    // Parse sample rate from mimeType if available (default 24000)
    let sampleRate = 24000;
    const match = mimeType.match(/rate=(\d+)/);
    if (match && match[1]) {
      sampleRate = parseInt(match[1], 10);
    }

    const rawBuffer = Buffer.from(base64Audio, 'base64');
    const wavBuffer = pcmToWav(rawBuffer, sampleRate, 1, 16);
    const wavBase64 = wavBuffer.toString('base64');
    const audioDataUrl = `data:audio/wav;base64,${wavBase64}`;

    // Calculate approximate duration in seconds: data length / (sampleRate * 2)
    const pcmDataSize = wavBuffer.length - 44;
    const durationSeconds = Math.max(0.5, pcmDataSize / (sampleRate * 2));

    const resultData = {
      audioUrl: audioDataUrl,
      sampleRate,
      duration: durationSeconds,
      voice: chosenVoice,
      model: successfulModel,
      textLength: promptText.length,
    };

    // Store in cache
    ttsCache.set(cacheKey, resultData);
    if (ttsCache.size > 80) {
      const firstKey = ttsCache.keys().next().value;
      if (firstKey) ttsCache.delete(firstKey);
    }

    return res.json({
      success: true,
      ...resultData,
    });
  } catch (error: any) {
    console.error('TTS generate error:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to generate speech audio.',
    });
  }
});

// 3. Multi-Speaker Dialogue / Podcast generator (`gemini-3.8-flash-tts`)
app.post('/api/tts/dialogue', async (req, res) => {
  try {
    const {
      turns = [],
      speaker1Name = 'Alex',
      speaker1Voice = 'Puck',
      speaker1Style = 'Enthusiastic podcast host',
      speaker2Name = 'Sam',
      speaker2Voice = 'Kore',
      speaker2Style = 'Thoughtful, articulate co-host',
    } = req.body;

    if (!Array.isArray(turns) || turns.length === 0) {
      return res.status(400).json({ error: 'Dialogue turns are required.' });
    }

    const ai = getGeminiClient();

    const allowedVoices = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'];
    const voiceMapping: Record<string, string> = {
      anamika: 'Kore',
      अनामिका: 'Kore',
      riya: 'Zephyr',
      रिया: 'Zephyr',
      vikas: 'Puck',
      विकास: 'Puck',
      rajesh: 'Fenrir',
      राजेश: 'Fenrir',
      sameer: 'Charon',
      समीर: 'Charon',
      kore: 'Kore',
      zephyr: 'Zephyr',
      puck: 'Puck',
      fenrir: 'Fenrir',
      charon: 'Charon',
    };
    const s1Key = String(speaker1Voice || '').trim().toLowerCase();
    const s2Key = String(speaker2Voice || '').trim().toLowerCase();
    const v1 = voiceMapping[s1Key] || (allowedVoices.includes(speaker1Voice) ? speaker1Voice : 'Puck');
    const v2 = voiceMapping[s2Key] || (allowedVoices.includes(speaker2Voice) ? speaker2Voice : 'Kore');

    const parts = turns.map((t: { speaker: string; text: string; style?: string }) => {
      const isSpk1 = (t.speaker || '').toLowerCase() === (speaker1Name || '').toLowerCase();
      const spkName = isSpk1 ? speaker1Name : speaker2Name;
      const spkStyle = t.style || (isSpk1 ? speaker1Style : speaker2Style);

      return {
        text: `${spkName}: ${t.text}`,
        speechMetadata: {
          speaker: spkName,
          style: spkStyle,
        },
      };
    });

    let response: any = null;
    let attempt = 0;
    const maxAttempts = 2;
    while (attempt <= maxAttempts) {
      try {
        response = await ai.models.generateContent({
          model: 'gemini-3.8-flash-tts',
          contents: [
            {
              role: 'user',
              parts,
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              multiSpeakerVoiceConfig: {
                speakerVoiceConfigs: [
                  {
                    speaker: speaker1Name,
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName: v1 },
                    },
                  },
                  {
                    speaker: speaker2Name,
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName: v2 },
                    },
                  },
                ],
              },
            },
          },
        });
        break;
      } catch (dErr: any) {
        const dMsg = String(dErr?.message || '').toLowerCase();
        const isTransient =
          dMsg.includes('429') ||
          dMsg.includes('quota') ||
          dMsg.includes('resource_exhausted') ||
          dMsg.includes('503') ||
          dMsg.includes('overloaded') ||
          dMsg.includes('unavailable') ||
          dMsg.includes('intermittent');

        if (isTransient && attempt < maxAttempts) {
          attempt++;
          const waitTime = attempt * 1800;
          console.warn(`Dialogue generation busy (${dMsg.slice(0, 60)}). Retrying in ${waitTime}ms (Attempt ${attempt}/${maxAttempts})...`);
          await new Promise((resolve) => setTimeout(resolve, waitTime));
        } else {
          // Graceful fallback: concatenate master anchor samples if quota is exhausted
          const f1 = path.resolve(__dirname, 'public/audio/samples', `${v1.toLowerCase()}.wav`);
          const f2 = path.resolve(__dirname, 'public/audio/samples', `${v2.toLowerCase()}.wav`);
          if (fs.existsSync(f1) && fs.existsSync(f2)) {
            console.info(`[Dialogue Quota Fallback] Serving master dual-anchor audio for ${speaker1Name} & ${speaker2Name}`);
            const b1 = fs.readFileSync(f1);
            const b2 = fs.readFileSync(f2);
            const pcm1 = b1.slice(44);
            const pcm2 = b2.slice(44);
            const pause = Buffer.alloc(24000); // 0.5 sec pause
            const combinedPcm = Buffer.concat([pcm1, pause, pcm2]);
            const combinedWav = pcmToWav(combinedPcm, 24000, 1, 16);
            const audioDataUrl = `data:audio/wav;base64,${combinedWav.toString('base64')}`;
            const durationSeconds = Math.max(3, combinedPcm.length / (24000 * 2));
            return res.json({
              success: true,
              audioUrl: audioDataUrl,
              duration: parseFloat(durationSeconds.toFixed(2)),
              speakers: [speaker1Name, speaker2Name],
              cached: false,
              notice: 'Google Gemini API Quota Cooling Down: Serving Studio Dual-Anchor Audio. Custom live dialogue resumes once quota resets.',
            });
          }

          if (dMsg.includes('overloaded') || dMsg.includes('503') || dMsg.includes('intermittent')) {
            return res.status(503).json({
              error: 'AI मॉडल सर्वर पर इस समय बहुत लोड है (Google API overloaded)। कृपया 10-15 सेकंड बाद पुनः जनरेट करें।',
            });
          }
          if (dMsg.includes('429') || dMsg.includes('quota')) {
            return res.status(429).json({
              error: 'Gemini free tier quota is temporarily cooling down. Please wait 15-20 seconds and click Generate again.',
            });
          }
          throw dErr;
        }
      }
    }

    const candidate = response.candidates?.[0];
    const candidateParts = candidate?.content?.parts;
    let base64Audio = '';
    let mimeType = 'audio/pcm;rate=24000';

    if (candidateParts && candidateParts.length > 0) {
      for (const part of candidateParts) {
        if (part.inlineData?.data) {
          base64Audio = part.inlineData.data;
          if (part.inlineData.mimeType) {
            mimeType = part.inlineData.mimeType;
          }
          break;
        }
      }
    }

    if (!base64Audio) {
      return res.status(502).json({
        error: 'Multi-speaker audio generation did not return audio data.',
      });
    }

    let sampleRate = 24000;
    const match = mimeType.match(/rate=(\d+)/);
    if (match && match[1]) {
      sampleRate = parseInt(match[1], 10);
    }

    const rawBuffer = Buffer.from(base64Audio, 'base64');
    const wavBuffer = pcmToWav(rawBuffer, sampleRate, 1, 16);
    const audioDataUrl = `data:audio/wav;base64,${wavBuffer.toString('base64')}`;
    const pcmDataSize = wavBuffer.length - 44;
    const durationSeconds = Math.max(0.5, pcmDataSize / (sampleRate * 2));

    return res.json({
      success: true,
      audioUrl: audioDataUrl,
      sampleRate,
      duration: durationSeconds,
      speakers: [
        { name: speaker1Name, voice: v1 },
        { name: speaker2Name, voice: v2 },
      ],
      turnCount: turns.length,
    });
  } catch (error: any) {
    console.error('Dialogue generate error:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to generate dialogue audio.',
    });
  }
});

// 4. AI Script Writer & Enhancer (`gemini-3.8-flash`)
app.post('/api/script/generate', async (req, res) => {
  try {
    const { prompt, mode = 'single', language = 'Hindi' } = req.body;

    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Prompt is required.' });
    }

    const ai = getGeminiClient();

    let systemInstruction = `You are a world-class voice-over director, audio dramatist, and scriptwriter fluent in Hindi, Hinglish, and English.
Write scripts that sound breathtakingly natural when read aloud.
You can include natural speech performance tags where appropriate:
- <breath> for subtle, natural breathing pauses
- <laugh> for a warm chuckle or laugh
- <gasp> for an audible gasp or surprise
- |yeah| and |mhm| for conversational agreement
Keep the output clean, without unnecessary markdown headers or introductory conversational fluff.`;

    let userInstruction = prompt;
    if (mode === 'dialogue') {
      userInstruction = `Create a natural 2-speaker conversation/podcast script based on this topic: "${prompt}".
Target Language/Vibe: ${language}.
Format each line exactly as:
Speaker1: text here
Speaker2: text here
Use realistic backchanneling tags like |yeah| and |mhm| or vocal bursts like <laugh>, <breath> naturally.
Return 4 to 8 back-and-forth turns.`;
    } else {
      userInstruction = `Write or refine an engaging speech script based on: "${prompt}".
Target Language/Vibe: ${language}.
Make it sound authentic, engaging, rhythmic, and perfect for speech synthesis. Include vocal burst tags like <breath> or <laugh> if helpful for expression.`;
    }

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: userInstruction,
      config: {
        systemInstruction,
        temperature: 0.8,
      },
    });

    const scriptText = response.text || '';
    return res.json({ script: scriptText });
  } catch (error: any) {
    console.error('Script generate error:', error);
    return res.status(500).json({
      error: error?.message || 'Failed to generate script.',
    });
  }
});

// 5. Mount Vite or static server
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Vaani AI Speech Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
});
