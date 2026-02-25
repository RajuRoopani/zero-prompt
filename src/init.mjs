// src/init.mjs — `zero-prompt init` interactive flow

import fs from 'node:fs';
import path from 'node:path';
import { detectStack } from './detect.mjs';
import { buildClaudeMd, mergeSettings, writeOutputs } from './generate.mjs';
import { installProfile } from './install.mjs';
import { enhance, applyEnhancement } from './enhance.mjs';
import { prompt, confirm } from './utils.mjs';

/**
 * Main init flow.
 *
 * @param {string} cwd
 * @param {{ yes?: boolean }} opts - `--yes` skips all confirmations and uses defaults
 */
export async function init(cwd, opts = {}) {
  const auto = opts.yes ?? false;

  console.log('\nzero-prompt init — Claude Code project setup\n');

  // ── Step 1: Detect stack ──────────────────────────────────────────────────
  console.log('Detecting stack...');
  const detection = detectStack(cwd);

  console.log(`\nDetected signals:`);
  for (const signal of detection.signals) {
    console.log(`  • ${signal}`);
  }
  console.log(`\nSuggested profiles: ${detection.profiles.join(', ') || 'security-baseline'}`);

  // ── Step 2: Confirm profiles ──────────────────────────────────────────────
  const profilesToInstall = [];
  for (const profileName of detection.profiles) {
    const should = auto
      ? true
      : await confirm(`Install profile '${profileName}'?`, true);
    if (should) profilesToInstall.push(profileName);
  }

  // ── Step 3: Install profiles ──────────────────────────────────────────────
  const profileSettingsArr = [];

  for (const profileName of profilesToInstall) {
    process.stdout.write(`Installing ${profileName}...`);
    try {
      const { settingsJson } = installProfile(profileName, cwd);
      profileSettingsArr.push(settingsJson);
      console.log(' done');
    } catch (err) {
      console.log(` failed (${err.message})`);
      console.log(`  Tip: make sure 'zero-prompt-profile-${profileName}' is published on npm.`);
    }
  }

  // ── Step 4: Gather project details ───────────────────────────────────────
  let answers;
  if (auto) {
    answers = {
      projectName:    detection.projectName,
      description:    '',
      protectedFiles: '',
      offLimits:      '',
    };
  } else {
    console.log('\nProject details (press Enter to skip):\n');
    answers = {
      projectName:    await prompt(`Project name [${detection.projectName}]: `) || detection.projectName,
      description:    await prompt('One-line description: '),
      protectedFiles: await prompt('Protected files (comma-separated, e.g. schema.prisma, .env.vault): '),
      offLimits:      await prompt('Off-limits services (comma-separated, e.g. prod-db, payment-api): '),
    };
  }

  // ── Step 5: Generate CLAUDE.md ────────────────────────────────────────────
  console.log('\nGenerating CLAUDE.md...');
  let claudeMd = buildClaudeMd(detection, profilesToInstall, answers);

  // ── Step 6: Optionally enhance with Claude API ────────────────────────────
  if (process.env.ANTHROPIC_API_KEY) {
    process.stdout.write('Enhancing with Claude API...');
    try {
      const enhancement = await enhance(detection, claudeMd, answers);
      claudeMd = applyEnhancement(claudeMd, enhancement);
      console.log(' done');
    } catch {
      console.log(' skipped (API error)');
    }
  } else {
    // Clear remaining placeholders
    claudeMd = claudeMd.replace(/\{\{\w+\}\}/g, '');
  }

  // ── Step 7: Merge settings ───────────────────────────────────────────────
  const mergedSettings = mergeSettings(profileSettingsArr, cwd);

  // ── Step 8: Overwrite guard ───────────────────────────────────────────────
  const claudeMdPath = path.join(cwd, 'CLAUDE.md');
  const settingsPath = path.join(cwd, '.claude', 'settings.json');

  if (!auto && (fs.existsSync(claudeMdPath) || fs.existsSync(settingsPath))) {
    const existing = [];
    if (fs.existsSync(claudeMdPath)) existing.push('CLAUDE.md');
    if (fs.existsSync(settingsPath)) existing.push('.claude/settings.json');
    const ok = await confirm(`\n${existing.join(' and ')} already exist. Overwrite?`, false);
    if (!ok) {
      console.log('Aborted — no files written.');
      return;
    }
  }

  // ── Step 9: Write files ───────────────────────────────────────────────────
  const { claudeMdPath: written1, settingsPath: written2 } = writeOutputs(
    cwd, claudeMd, mergedSettings
  );

  console.log(`\nDone!\n`);
  console.log(`  ${written1}`);
  console.log(`  ${written2}`);
  if (profilesToInstall.length > 0) {
    console.log(`  .claude/hooks/  (${profilesToInstall.length} profile(s))`);
  }
  console.log('\nNext steps:');
  console.log('  • Review and customize CLAUDE.md for your project');
  console.log('  • Run: zero-prompt add no-secrets  (or other features)');
  console.log('  • Commit CLAUDE.md + .claude/ to your repo\n');
}
