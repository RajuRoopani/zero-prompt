// src/add.mjs — `zero-prompt add <feature>` command
// Inline snippets, no npm needed. Idempotent (checks header before append).

import fs from 'node:fs';
import path from 'node:path';

// ── Feature definitions ────────────────────────────────────────────────────

const FEATURES = {
  'no-secrets': {
    description: 'Block hardcoded secrets in CLAUDE.md + install PreToolUse hook',
    claudeMdSection: `
## No Hardcoded Secrets
<!-- zero-prompt:no-secrets -->
- NEVER write API keys, tokens, passwords, or credentials directly in source files
- Use environment variables or a secrets manager (Vault, AWS Secrets Manager, Azure Key Vault)
- Always add \`.env\` to \`.gitignore\`; provide \`.env.example\` with placeholder values
- If a secret is accidentally committed, rotate it immediately
`,
    hook: null, // provided by security-baseline profile — suggest installing that instead
  },

  'require-tests': {
    description: 'Require tests for new features and bug fixes',
    claudeMdSection: `
## Test Requirements
<!-- zero-prompt:require-tests -->
- Every new feature MUST include at least one test covering the happy path
- Every bug fix MUST include a test that would have caught the bug
- Do not mark a task complete until tests pass locally
- Prefer unit tests for pure logic; integration tests for side-effecting code
`,
    hook: null,
  },

  'conventional-commits': {
    description: 'Enforce Conventional Commits format in commit messages',
    claudeMdSection: `
## Conventional Commits
<!-- zero-prompt:conventional-commits -->
- All commit messages MUST follow: \`<type>(<scope>): <description>\`
- Types: feat, fix, docs, style, refactor, test, chore, perf, ci
- Examples:
  - \`feat(auth): add OAuth2 login flow\`
  - \`fix(api): return 404 when resource missing\`
  - \`chore(deps): upgrade @anthropic-ai/sdk to 0.39\`
- Breaking changes: add \`!\` after type or add \`BREAKING CHANGE:\` footer
`,
    hook: null,
  },

  'no-direct-db': {
    description: 'Prevent direct DB access from controllers/routes',
    claudeMdSection: `
## No Direct Database Access in Controllers
<!-- zero-prompt:no-direct-db -->
- Controllers and route handlers MUST NOT contain database queries
- All data access goes through a repository or service layer
- The call chain is: Controller → Service → Repository → DB
- This enables unit testing controllers without a real database
`,
    hook: null,
  },
};

/**
 * Add a feature snippet to CLAUDE.md (idempotent).
 *
 * @param {string} featureName
 * @param {string} cwd
 */
export function addFeature(featureName, cwd) {
  const feature = FEATURES[featureName];
  if (!feature) {
    console.error(`Unknown feature: ${featureName}`);
    console.error(`Available features: ${Object.keys(FEATURES).join(', ')}`);
    process.exit(1);
  }

  const claudeMdPath = path.join(cwd, 'CLAUDE.md');
  const marker = `<!-- zero-prompt:${featureName} -->`;

  // Idempotency check
  const existing = fs.existsSync(claudeMdPath) ? fs.readFileSync(claudeMdPath, 'utf8') : '';
  if (existing.includes(marker)) {
    console.log(`Feature '${featureName}' already present in CLAUDE.md — skipping.`);
    return;
  }

  // Append section
  fs.appendFileSync(claudeMdPath, feature.claudeMdSection, 'utf8');
  console.log(`Added '${featureName}' section to CLAUDE.md`);

  if (feature.hook) {
    console.log(`Note: ${featureName} also has a hook. Run 'zero-prompt install security-baseline' to install it.`);
  }
}

export { FEATURES };
