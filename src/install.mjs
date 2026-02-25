// src/install.mjs — Install a zero-prompt profile package
// Pattern: npm install to /tmp → copy files → cleanup.
// Profile is NOT added to project's package.json (zero dep footprint).

import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import os from 'node:os';
import { readJSON } from './utils.mjs';

const PROFILE_PKG_PREFIX = 'zero-prompt-profile-';

/**
 * Resolve npm package name from profile short name.
 * e.g. 'security-baseline' → 'zero-prompt-profile-security-baseline'
 */
function pkgName(profileName) {
  return profileName.startsWith(PROFILE_PKG_PREFIX)
    ? profileName
    : `${PROFILE_PKG_PREFIX}${profileName}`;
}

/**
 * Install a profile package from npm into a temp dir and copy its contents.
 *
 * @param {string} profileName - short name like 'security-baseline'
 * @param {string} cwd         - target project root
 * @returns {{ profileJson: object, settingsJson: object }}
 */
export function installProfile(profileName, cwd) {
  const pkg = pkgName(profileName);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'zero-prompt-'));

  try {
    // Write minimal package.json so npm is happy
    fs.writeFileSync(
      path.join(tmpDir, 'package.json'),
      JSON.stringify({ name: 'zero-prompt-install-tmp', version: '1.0.0', private: true }),
    );

    // Install profile package
    execSync(`npm install ${pkg} --no-save --prefer-offline --loglevel=error`, {
      cwd: tmpDir,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    const profileDir = path.join(tmpDir, 'node_modules', pkg);
    return copyProfileFiles(profileDir, profileName, cwd);

  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

/**
 * Copy profile files from an extracted package dir into the project.
 * Used both by installProfile() (npm path) and for local profiles.
 *
 * @param {string} profileDir  - path to extracted profile package
 * @param {string} profileName - short name
 * @param {string} cwd         - target project root
 * @returns {{ profileJson: object, settingsJson: object }}
 */
function copyProfileFiles(profileDir, profileName, cwd) {
  const hooksDestDir = path.join(cwd, '.claude', 'hooks');
  fs.mkdirSync(hooksDestDir, { recursive: true });

  // Copy hook scripts
  const hooksSourceDir = path.join(profileDir, 'hooks');
  if (fs.existsSync(hooksSourceDir)) {
    for (const file of fs.readdirSync(hooksSourceDir)) {
      const src  = path.join(hooksSourceDir, file);
      const dest = path.join(hooksDestDir, file);
      fs.copyFileSync(src, dest);
      fs.chmodSync(dest, 0o755);
    }
  }

  const profileJson  = readJSON(path.join(profileDir, 'profile.json'))  ?? {};
  const settingsJson = readJSON(path.join(profileDir, 'settings.json')) ?? {};

  return { profileJson, settingsJson };
}

/**
 * List available profile names by querying npm registry.
 * Falls back to built-in list on error.
 */
export async function listAvailableProfiles() {
  const builtIn = [
    'nextjs-typescript',
    'python-fastapi',
    'security-baseline',
    'microsoft-dotnet',
  ];

  try {
    const result = execSync(
      `npm search ${PROFILE_PKG_PREFIX} --json --prefer-offline 2>/dev/null`,
      { encoding: 'utf8', timeout: 8000 }
    );
    const packages = JSON.parse(result);
    const matched = packages
      .filter(p => p.name.startsWith(PROFILE_PKG_PREFIX))
      .map(p => ({
        name: p.name.replace(PROFILE_PKG_PREFIX, ''),
        description: p.description,
        version: p.version,
      }));
    return matched.length > 0 ? matched : builtIn.map(name => ({ name, description: '', version: 'latest' }));
  } catch {
    return builtIn.map(name => ({ name, description: '', version: 'latest' }));
  }
}
