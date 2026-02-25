// src/generate.mjs — CLAUDE.md + settings.json writer

import fs from 'node:fs';
import path from 'node:path';
import { fileExists, readJSON, templatesDir } from './utils.mjs';

/**
 * Fill {{PLACEHOLDER}} tokens in a template string.
 */
function fillTemplate(template, vars) {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => vars[key] ?? '');
}

/**
 * Build the CLAUDE.md content from the base template + detection + profile + user answers.
 *
 * @param {object} detection  - result of detectStack()
 * @param {string[]} profiles - installed profile names
 * @param {object} answers    - { projectName, description, protectedFiles, offLimits }
 * @returns {string}          - full CLAUDE.md content
 */
export function buildClaudeMd(detection, profiles, answers) {
  const tmplPath = path.join(templatesDir(), 'CLAUDE.md.base');
  const template = fs.readFileSync(tmplPath, 'utf8');

  const frameworkLine = detection.framework
    ? `${detection.framework} (${detection.language})`
    : detection.language;

  const profileSection = profiles.length > 0
    ? `Profiles installed: ${profiles.join(', ')}.\nSee the \`.claude/\` directory for stack-specific hooks and conventions.`
    : '';

  const protectedFiles = answers.protectedFiles?.trim()
    ? `Never directly modify these files without explicit confirmation:\n- ${answers.protectedFiles.split(',').map(f => f.trim()).join('\n- ')}`
    : '';

  const offLimits = answers.offLimits?.trim()
    ? `Off-limits services / systems (do not call or import):\n- ${answers.offLimits.split(',').map(s => s.trim()).join('\n- ')}`
    : '';

  const vars = {
    PROJECT_NAME:       answers.projectName || detection.projectName,
    LANGUAGE:           detection.language,
    FRAMEWORK:          frameworkLine,
    PROJECT_DESCRIPTION: answers.description || '',
    PROFILE_CONTEXT:    profileSection,
    CODING_CONVENTIONS: '',  // filled by enhance.mjs if ANTHROPIC_API_KEY is set
    DO_NOT_TOUCH:       protectedFiles,
    ALWAYS_REMEMBER:    '',
    EXTRA_CONTEXT:      offLimits,
  };

  return fillTemplate(template, vars);
}

/**
 * Merge profile settings into the base settings.json.
 * Profiles are applied in order; hooks are concatenated (deduplicated by command).
 *
 * @param {object[]} profileSettings  - array of settings objects from profile packages
 * @param {string}   cwd              - project root
 * @returns {object}                  - merged settings object
 */
export function mergeSettings(profileSettings, cwd) {
  const basePath = path.join(templatesDir(), 'settings.base.json');
  const merged = readJSON(basePath) ?? { permissions: { allow: [], deny: [] }, hooks: {} };

  for (const ps of profileSettings) {
    // Merge permissions
    if (ps.permissions?.allow) {
      merged.permissions.allow = [...new Set([...(merged.permissions.allow ?? []), ...ps.permissions.allow])];
    }
    if (ps.permissions?.deny) {
      merged.permissions.deny = [...new Set([...(merged.permissions.deny ?? []), ...ps.permissions.deny])];
    }

    // Merge hooks — concatenate event arrays, dedup by command
    for (const [event, entries] of Object.entries(ps.hooks ?? {})) {
      if (!merged.hooks[event]) merged.hooks[event] = [];
      for (const entry of entries) {
        const cmds = merged.hooks[event].flatMap(e => e.hooks?.map(h => h.command) ?? []);
        const newCmds = entry.hooks?.map(h => h.command) ?? [];
        if (!newCmds.some(c => cmds.includes(c))) {
          merged.hooks[event].push(entry);
        }
      }
    }
  }

  return merged;
}

/**
 * Write CLAUDE.md and .claude/settings.json to disk.
 * Returns { claudeMdPath, settingsPath }.
 *
 * @param {string} cwd
 * @param {string} claudeMdContent
 * @param {object} settings
 * @param {{ overwrite?: boolean }} opts
 */
export function writeOutputs(cwd, claudeMdContent, settings, opts = {}) {
  const claudeMdPath = path.join(cwd, 'CLAUDE.md');
  const settingsDir  = path.join(cwd, '.claude');
  const settingsPath = path.join(settingsDir, 'settings.json');

  fs.mkdirSync(settingsDir, { recursive: true });

  fs.writeFileSync(claudeMdPath, claudeMdContent, 'utf8');
  fs.writeFileSync(settingsPath, JSON.stringify(settings, null, 2) + '\n', 'utf8');

  return { claudeMdPath, settingsPath };
}
