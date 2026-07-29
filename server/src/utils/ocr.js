import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let Tesseract = null;
try {
  Tesseract = (await import('tesseract.js')).default;
} catch (error) {
  console.warn('tesseract.js not available:', error.message);
}

export const extractTextFromImage = async (imagePathOrUrl) => {
  if (!Tesseract || !imagePathOrUrl) {
    return '';
  }

  try {
    let target = imagePathOrUrl;
    if (imagePathOrUrl.startsWith('data:image/')) {
      target = imagePathOrUrl;
    } else if (imagePathOrUrl.startsWith('/uploads/')) {
      target = path.join(__dirname, '..', '..', 'public', imagePathOrUrl);
      if (!fs.existsSync(target)) return '';
    } else if (!imagePathOrUrl.startsWith('http') && !fs.existsSync(target)) {
      return '';
    }

    const {
      data: { text },
    } = await Tesseract.recognize(target, 'eng', {
      logger: () => {},
    });

    return text ? text.trim() : '';
  } catch (error) {
    console.error('OCR error:', error.message);
    return '';
  }
};

export default { extractTextFromImage };
