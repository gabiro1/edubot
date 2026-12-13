const DEFAULT_PROVIDER_ORDER = ['gemini', 'groq', 'openrouter'];
const DEFAULT_TIMEOUT_MS = 5_000;
const DEFAULT_COOLDOWN_MS = 30_000;

function positiveInteger(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export const AI_PROVIDER_ORDER = (process.env.AI_PROVIDER_ORDER || DEFAULT_PROVIDER_ORDER.join(','))
  .split(',')
  .map((provider) => provider.trim().toLowerCase())
  .filter((provider, index, providers) => provider && providers.indexOf(provider) === index);

export const AI_PROVIDER_TIMEOUT_MS = positiveInteger(
  process.env.AI_PROVIDER_TIMEOUT_MS,
  DEFAULT_TIMEOUT_MS
);

export const AI_PROVIDER_COOLDOWN_MS = positiveInteger(
  process.env.AI_PROVIDER_COOLDOWN_MS,
  DEFAULT_COOLDOWN_MS
);

export function getOpenAiCompatibleProviderConfig(provider) {
  if (provider === 'groq') {
    return {
      name: 'Groq',
      apiKey: process.env.GROQ_API_KEY,
      model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
      url: process.env.GROQ_API_URL || 'https://api.groq.com/openai/v1/chat/completions'
    };
  }

  if (provider === 'openrouter') {
    return {
      name: 'OpenRouter',
      apiKey: process.env.OPENROUTER_API_KEY,
      model: process.env.OPENROUTER_MODEL || 'openrouter/free',
      url: process.env.OPENROUTER_API_URL || 'https://openrouter.ai/api/v1/chat/completions',
      referer: process.env.OPENROUTER_HTTP_REFERER || process.env.CLIENT_URL || 'http://localhost:3000',
      appName: process.env.OPENROUTER_APP_NAME || 'EduBot'
    };
  }

  return null;
}

export function hasProviderCredentials(provider) {
  if (provider === 'gemini') {
    return Boolean(process.env.GEMINI_API_KEY);
  }

  return Boolean(getOpenAiCompatibleProviderConfig(provider)?.apiKey);
}
