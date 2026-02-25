// src/list.mjs — `zero-prompt list` command

import path from 'node:path';
import fs from 'node:fs';
import { listAvailableProfiles } from './install.mjs';

/**
 * Show installed + available profiles.
 *
 * @param {string} cwd
 */
export async function listProfiles(cwd) {
  const hooksDir = path.join(cwd, '.claude', 'hooks');
  const installedHooks = fs.existsSync(hooksDir)
    ? new Set(fs.readdirSync(hooksDir))
    : new Set();

  console.log('\nAvailable zero-prompt profiles:\n');

  const profiles = await listAvailableProfiles();

  for (const profile of profiles) {
    // Guess if installed by looking for a hook matching the profile name
    const profileHookPatterns = {
      'nextjs-typescript': 'pre-edit-check.sh',
      'python-fastapi':    'lint-check.sh',
      'security-baseline': 'no-secrets.sh',
      'microsoft-dotnet':  'build-check.sh',
    };
    const hookFile = profileHookPatterns[profile.name] ?? '';
    const installed = hookFile && installedHooks.has(hookFile);

    const status = installed ? '✓ installed' : '  available';
    const desc = profile.description ? `  ${profile.description}` : '';
    console.log(`  ${status}  ${profile.name}${desc}`);
  }

  console.log('\nTo install a profile:\n  zero-prompt install <profile-name>\n');
}
