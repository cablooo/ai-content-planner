import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const SERVER_ROOT = path.resolve(here, '..');

try {
  process.loadEnvFile(path.join(SERVER_ROOT, '.env'));
} catch {
  // No .env file: the template generator is used.
}

const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'] as const;
type Effort = (typeof EFFORTS)[number];
const effort = process.env.CLAUDE_EFFORT as Effort | undefined;

export const config = {
  port: Number(process.env.PORT) || 4500,
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || undefined,
  llmMode: process.env.LLM_MODE === 'mock' ? 'mock' : 'auto',
  claudeModel: process.env.CLAUDE_MODEL || 'claude-opus-5-5',
  // Creative writing benefits from a little more thought than triage; medium is the model default.
  claudeEffort: (effort && EFFORTS.includes(effort) ? effort : 'medium') as Effort,
  clientDist: path.resolve(SERVER_ROOT, '../client/dist'),
};

export const useClaude = () => config.llmMode !== 'mock' && !!config.anthropicApiKey;
