/**
 * Anthropic API integration for retirement planning chat.
 * Uses Claude Sonnet 4 for conversational retirement advice.
 */

const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-sonnet-4-20250514';
const MAX_TOKENS = 4096;

/**
 * Call Anthropic API with retirement planning context.
 *
 * @param {{
 *   systemPrompt: string,
 *   messages: Array<{role: 'user' | 'assistant', content: string}>,
 * }} params
 * @returns {Promise<string>} Assistant's response
 * @throws {Error} If API call fails or API key is missing
 */
export async function callAnthropicAPI({ systemPrompt, messages }) {
  const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY;

  if (!apiKey) {
    throw new Error('VITE_ANTHROPIC_API_KEY not found in environment variables');
  }

  // Convert messages to Anthropic format
  const anthropicMessages = messages.map(msg => ({
    role: msg.role,
    content: msg.content,
  }));

  const response = await fetch(ANTHROPIC_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: systemPrompt,
      messages: anthropicMessages,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: { message: response.statusText } }));
    throw new Error(error.error?.message || `API request failed with status ${response.status}`);
  }

  const data = await response.json();

  // Extract text content from response
  const textContent = data.content.find(block => block.type === 'text');
  if (!textContent) {
    throw new Error('No text content in API response');
  }

  return textContent.text;
}
