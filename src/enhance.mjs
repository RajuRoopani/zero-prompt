// src/enhance.mjs — Claude API enhancement for CLAUDE.md
// Only runs when ANTHROPIC_API_KEY is set in environment.

import Anthropic from '@anthropic-ai/sdk';

const MODEL = 'claude-sonnet-4-6';
const MAX_TOKENS = 4096;

const SYSTEM_PROMPT = `You are a senior software architect helping set up a Claude Code project configuration.
Given information about a project's tech stack, generate opinionated coding conventions for a CLAUDE.md file.

Respond with a JSON object inside a markdown code block (\`\`\`json ... \`\`\`) with this structure:
{
  "codingConventions": "multi-line string with bullet-point conventions specific to this stack",
  "alwaysRemember": "2-3 short reminders Claude should always follow for this project",
  "extraContext": "any other important project-specific notes (or empty string)"
}

Be specific to the detected framework and language. Keep each section concise (5-8 bullets max).`;

/**
 * Enhance CLAUDE.md content using Claude.
 *
 * @param {object} detection - result of detectStack()
 * @param {string} rawClaudeMd - the template-filled CLAUDE.md content
 * @param {object} answers - user answers from init flow
 * @returns {Promise<{codingConventions: string, alwaysRemember: string, extraContext: string} | null>}
 */
export async function enhance(detection, rawClaudeMd, answers) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return null;

  const client = new Anthropic({ apiKey });

  const userMessage = `Project: ${answers.projectName || detection.projectName}
Description: ${answers.description || 'Not provided'}
Language: ${detection.language}
Framework: ${detection.framework || 'none'}
Runtime: ${detection.runtime || 'unknown'}
Detected signals: ${detection.signals.join(', ')}
Profiles to install: ${detection.profiles.join(', ')}

Generate specific, actionable coding conventions for this project's CLAUDE.md.`;

  try {
    const response = await client.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: userMessage }],
    });

    const text = response.content[0]?.text ?? '';
    const match = text.match(/```json\s*([\s\S]*?)\s*```/);
    if (!match) return null;

    return JSON.parse(match[1]);
  } catch {
    return null;
  }
}

/**
 * Apply enhancement result to a CLAUDE.md string by filling the placeholder sections.
 *
 * @param {string} claudeMd
 * @param {{ codingConventions: string, alwaysRemember: string, extraContext: string }} enhancement
 * @returns {string}
 */
export function applyEnhancement(claudeMd, enhancement) {
  if (!enhancement) return claudeMd;

  let result = claudeMd;

  if (enhancement.codingConventions) {
    result = result.replace('{{CODING_CONVENTIONS}}', enhancement.codingConventions);
  }
  if (enhancement.alwaysRemember) {
    result = result.replace('{{ALWAYS_REMEMBER}}', enhancement.alwaysRemember);
  }
  if (enhancement.extraContext) {
    // Append to {{EXTRA_CONTEXT}} rather than replace, in case user already provided off-limits
    result = result.replace(
      '{{EXTRA_CONTEXT}}',
      [result.match(/\{\{EXTRA_CONTEXT\}\}/)?.[0] ? '' : '', enhancement.extraContext].filter(Boolean).join('\n\n')
    );
  }

  // Clear any remaining unfilled placeholders
  result = result.replace(/\{\{\w+\}\}/g, '');

  return result;
}
