import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { getGroq, isGroqAvailable } from './groq.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const transcribeAudio = async (audioPathOrUrl) => {
  if (!isGroqAvailable()) {
    return '[Audio transcription unavailable - Groq API not configured]';
  }

  try {
    let audioPath = audioPathOrUrl;
    if (audioPathOrUrl && audioPathOrUrl.startsWith('/uploads/')) {
      audioPath = path.join(__dirname, '..', '..', 'public', audioPathOrUrl);
    }

    if (audioPath && !fs.existsSync(audioPath) && !audioPathOrUrl.startsWith('http')) {
      return '';
    }

    const groq = getGroq();

    const fileBuffer = fs.readFileSync(audioPath);
    const fileName = path.basename(audioPath);
    const ext = path.extname(audioPath).toLowerCase();

    const mimeMap = {
      '.mp3': 'audio/mpeg',
      '.wav': 'audio/wav',
      '.ogg': 'audio/ogg',
      '.m4a': 'audio/m4a',
      '.webm': 'audio/webm',
      '.amr': 'audio/amr',
      '.flac': 'audio/flac',
    };
    const mimeType = mimeMap[ext] || 'audio/mpeg';

    const file = new File([fileBuffer], fileName, { type: mimeType });

    const transcription = await groq.audio.transcriptions.create({
      file,
      model: 'whisper-large-v3',
      language: 'en',
      response_format: 'text',
    });

    return (typeof transcription === 'string' ? transcription : transcription.text || '').trim();
  } catch (error) {
    console.error('Audio transcription error:', error.message);
    return '';
  }
};

export default { transcribeAudio };
