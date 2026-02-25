#!/usr/bin/env node
// src/cli.mjs — zero-prompt CLI entry point

import { parseArgs } from 'node:util';
import path from 'node:path';
import { init } from './init.mjs';
import { listProfiles } from './list.mjs';
import { installProfile } from './install.mjs';
import { addFeature, FEATURES } from './add.mjs';

const VERSION = '0.1.0';
const cwd = process.cwd();

const USAGE = `
zero-prompt — Claude Code project setup in one command

Usage:
  zero-prompt init              Detect stack, install profiles, generate CLAUDE.md
  zero-prompt init --yes        Non-interactive (use all defaults)
  zero-prompt install <profile> Install a single profile
  zero-prompt list              List available profiles
  zero-prompt add <feature>     Add a feature snippet to CLAUDE.md

Available features for 'add':
  ${Object.entries(FEATURES).map(([k, v]) => `${k.padEnd(24)} ${v.description}`).join('\n  ')}

Examples:
  npx zero-prompt init
  npx zero-prompt install security-baseline
  npx zero-prompt add no-secrets
  npx zero-prompt list
`.trimStart();

async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
    console.log(USAGE);
    process.exit(args.length === 0 ? 1 : 0);
  }

  if (args[0] === '--version' || args[0] === '-v') {
    console.log(VERSION);
    process.exit(0);
  }

  const [command, ...rest] = args;

  switch (command) {
    case 'init': {
      const { values } = parseArgs({
        args: rest,
        options: { yes: { type: 'boolean', short: 'y', default: false } },
        strict: false,
      });
      await init(cwd, { yes: values.yes });
      break;
    }

    case 'install': {
      const profileName = rest[0];
      if (!profileName) {
        console.error('Usage: zero-prompt install <profile-name>');
        process.exit(1);
      }
      console.log(`Installing profile '${profileName}'...`);
      try {
        installProfile(profileName, cwd);
        console.log(`Done — profile '${profileName}' installed into .claude/`);
      } catch (err) {
        console.error(`Failed to install '${profileName}': ${err.message}`);
        process.exit(1);
      }
      break;
    }

    case 'list': {
      await listProfiles(cwd);
      break;
    }

    case 'add': {
      const featureName = rest[0];
      if (!featureName) {
        console.error('Usage: zero-prompt add <feature>');
        console.error(`Available: ${Object.keys(FEATURES).join(', ')}`);
        process.exit(1);
      }
      addFeature(featureName, cwd);
      break;
    }

    default:
      console.error(`Unknown command: ${command}`);
      console.log(USAGE);
      process.exit(1);
  }
}

main().catch(err => {
  console.error(err.message);
  process.exit(1);
});
