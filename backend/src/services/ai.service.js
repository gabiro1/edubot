import { GEMINI_MODEL, getGeminiClient } from '../config/gemini.js';
import {
  AI_PROVIDER_COOLDOWN_MS,
  AI_PROVIDER_ORDER,
  AI_PROVIDER_TIMEOUT_MS,
  getOpenAiCompatibleProviderConfig,
  hasProviderCredentials
} from '../config/ai.providers.js';
import { AppError } from '../middleware/error.middleware.js';
import {
  buildDocumentPrompt,
  buildQuizPrompt,
  buildTutorContents,
  EDU_BOT_SYSTEM_INSTRUCTION
} from '../utils/prompt.utils.js';

function getResponseText(response) {
  if (typeof response?.text === 'string') {
    return response.text;
  }

  if (typeof response?.text === 'function') {
    return response.text();
  }

  return response?.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || '')
    .join('') || '';
}

const providerCooldowns = new Map();

function getOpenAiMessageContent(parts = []) {
  const content = parts
    .map((part) => {
      if (typeof part?.text === 'string') {
        return part.text;
      }

      if (part?.inlineData?.data && part.inlineData.mimeType) {
        return {
          type: 'image_url',
          image_url: {
            url: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`
          }
        };
      }

      return null;
    })
    .filter(Boolean);

  if (content.every((part) => typeof part === 'string')) {
    return content.join('\n');
  }

  return content.map((part) => typeof part === 'string' ? { type: 'text', text: part } : part);
}

function buildOpenAiMessages(contents) {
  return contents.map((content) => ({
    role: content.role === 'model' ? 'assistant' : content.role,
    content: getOpenAiMessageContent(content.parts)
  }));
}

function isProviderCoolingDown(provider) {
  const retryAt = providerCooldowns.get(provider);
  return retryAt && retryAt > Date.now();
}

function markProviderUnavailable(provider) {
  providerCooldowns.set(provider, Date.now() + AI_PROVIDER_COOLDOWN_MS);
}

function clearProviderCooldown(provider) {
  providerCooldowns.delete(provider);
}

async function fetchWithTimeout(url, options) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), AI_PROVIDER_TIMEOUT_MS);

  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

async function generateWithGemini(contents, config) {
  const response = await getGeminiClient().models.generateContent({
    model: GEMINI_MODEL,
    contents,
    config: {
      systemInstruction: EDU_BOT_SYSTEM_INSTRUCTION,
      temperature: 0.4,
      ...config
    }
  });

  return getResponseText(response).trim();
}

async function generateWithOpenAiCompatibleProvider(provider, contents, config) {
  const providerConfig = getOpenAiCompatibleProviderConfig(provider);
  const headers = {
    Authorization: `Bearer ${providerConfig.apiKey}`,
    'Content-Type': 'application/json'
  };

  if (provider === 'openrouter') {
    headers['HTTP-Referer'] = providerConfig.referer;
    headers['X-Title'] = providerConfig.appName;
  }

  const requestBody = {
    model: providerConfig.model,
    messages: [
      { role: 'system', content: EDU_BOT_SYSTEM_INSTRUCTION },
      ...buildOpenAiMessages(contents)
    ],
    temperature: config.temperature ?? 0.4
  };

  if (config.responseMimeType === 'application/json') {
    requestBody.response_format = { type: 'json_object' };
  }

  const response = await fetchWithTimeout(providerConfig.url, {
    method: 'POST',
    headers,
    body: JSON.stringify(requestBody)
  });

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(`${providerConfig.name} responded with HTTP ${response.status}: ${payload?.error?.message || 'request failed'}`);
  }

  return payload?.choices?.[0]?.message?.content?.trim() || '';
}

async function generateFromProvider(provider, contents, config) {
  if (provider === 'gemini') {
    return generateWithGemini(contents, config);
  }

  return generateWithOpenAiCompatibleProvider(provider, contents, config);
}

async function generateContent(contents, config = {}) {
  const providers = AI_PROVIDER_ORDER.filter((provider) => (
    ['gemini', 'groq', 'openrouter'].includes(provider) &&
    hasProviderCredentials(provider) &&
    !isProviderCoolingDown(provider)
  ));

  if (providers.length === 0) {
    throw new AppError(
      'The AI service is not configured. Add at least one AI provider key.',
      503,
      'AI_NOT_CONFIGURED'
    );
  }

  const failures = [];

  for (const provider of providers) {
    try {
      const text = await generateFromProvider(provider, contents, config);

      if (!text) {
        throw new Error('provider returned an empty response');
      }

      clearProviderCooldown(provider);
      return text;
    } catch (error) {
      markProviderUnavailable(provider);
      failures.push(`${provider}: ${error.message}`);
      console.warn(`AI provider ${provider} failed; trying the next provider.`);
    }
  }

  throw new AppError(
    'The AI service is temporarily busy. Please try again in a moment.',
    502,
    'AI_PROVIDER_ERROR',
    { cause: new Error(failures.join('; ')) }
  );
}

function parseJsonResponse(text) {
  const fencedMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : text.trim();

  try {
    return JSON.parse(candidate);
  } catch {
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');

    if (firstBrace >= 0 && lastBrace > firstBrace) {
      try {
        return JSON.parse(candidate.slice(firstBrace, lastBrace + 1));
      } catch {
        // Fall through to the consistent invalid-response error below.
      }
    }

    throw new AppError(
      'The AI service returned an invalid structured response.',
      502,
      'AI_INVALID_RESPONSE'
    );
  }
}

function validateQuizResponse(payload, expectedQuestionCount) {
  if (!payload || !Array.isArray(payload.questions) || payload.questions.length !== expectedQuestionCount) {
    throw new AppError(
      'The AI service returned an invalid quiz.',
      502,
      'AI_INVALID_RESPONSE'
    );
  }

  const questions = payload.questions.map((question) => {
    if (!question || typeof question !== 'object') {
      throw new AppError('The AI service returned an invalid quiz.', 502, 'AI_INVALID_RESPONSE');
    }

    const questionText = typeof question.question === 'string' ? question.question.trim() : '';
    const options = Array.isArray(question.options)
      ? question.options.map((option) => typeof option === 'string' ? option.trim() : '')
      : [];
    const explanation = typeof question.explanation === 'string' ? question.explanation.trim() : '';

    if (
      !questionText ||
      questionText.length > 1_000 ||
      options.length !== 4 ||
      options.some((option) => !option || option.length > 300) ||
      new Set(options.map((option) => option.toLowerCase())).size !== 4 ||
      !Number.isInteger(question.correctAnswer) ||
      question.correctAnswer < 0 ||
      question.correctAnswer > 3 ||
      !explanation ||
      explanation.length > 2_000
    ) {
      throw new AppError('The AI service returned an invalid quiz.', 502, 'AI_INVALID_RESPONSE');
    }

    return {
      question: questionText,
      options,
      correctAnswer: question.correctAnswer,
      explanation
    };
  });

  return { questions };
}

export async function generateTutorReply({ history, message }) {
  return generateContent(buildTutorContents(history, message));
}

export async function answerDocumentQuestion({ question, chunks, filename, image }) {
  const parts = [{ text: buildDocumentPrompt(question, chunks, filename, Boolean(image)) }];

  if (image) {
    parts.push({ inlineData: { mimeType: image.mimeType, data: image.data } });
  }

  return generateContent([{ role: 'user', parts }]);
}

export async function generateQuizData({ subject, topic, difficulty, numberOfQuestions }) {
  const text = await generateContent([
    {
      role: 'user',
      parts: [{ text: buildQuizPrompt({ subject, topic, difficulty, numberOfQuestions }) }]
    }
  ], {
    responseMimeType: 'application/json',
    temperature: 0.2
  });

  return validateQuizResponse(parseJsonResponse(text), numberOfQuestions);
}

export { parseJsonResponse, validateQuizResponse };
