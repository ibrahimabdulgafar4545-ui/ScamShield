import Groq from 'groq-sdk';

const apiKey = process.env.GROQ_API_KEY;

let groq = null;

if (apiKey && apiKey !== 'your-groq-api-key-here') {
  groq = new Groq({ apiKey });
}

export const GROQ_MODEL = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

export const isGroqAvailable = () => Boolean(groq);

export const getGroq = () => {
  if (!groq) {
    throw new Error('Groq client is not configured. Set GROQ_API_KEY in .env');
  }
  return groq;
};

export const chatCompletion = async ({
  messages,
  model = GROQ_MODEL,
  temperature = 0.3,
  maxTokens = 1024,
  stream = false,
}) => {
  const client = getGroq();
  return client.chat.completions.create({
    messages,
    model,
    temperature,
    max_tokens: maxTokens,
    stream,
  });
};

export const streamCompletion = async ({ messages, model = GROQ_MODEL, temperature = 0.3 }) => {
  const client = getGroq();
  return client.chat.completions.create({
    messages,
    model,
    temperature,
    stream: true,
  });
};

export default {
  GROQ_MODEL,
  isGroqAvailable,
  getGroq,
  chatCompletion,
  streamCompletion,
};
