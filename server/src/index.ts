import { createApp } from './app';
import { config, useClaude } from './config';

createApp().listen(config.port, () => {
  console.log(`Postwise API on http://localhost:${config.port}`);
  console.log(useClaude() ? `Writing with ${config.claudeModel} (effort: ${config.claudeEffort})` : 'No ANTHROPIC_API_KEY: template mode (works offline, no costs)');
});
