#!/usr/bin/env node
// Keeps AI agent identities and attribution out of this repository's history.
// Used by the husky hooks and by CI. No dependencies, so it runs before `pnpm install`.
//
//   check-attribution.mjs identity              the author and committer of the next commit
//   check-attribution.mjs commit-msg <file>     a commit message
//   check-attribution.mjs branch [name]         a branch name (default: the current one)
//   check-attribution.mjs range <rev-range>     every commit in a range, e.g. origin/main..HEAD
//   check-attribution.mjs text <ENV_VAR>        a piece of text, e.g. a pull request body
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const AGENTS =
  '(?:claude|anthropic|copilot|cursor|codex|openai|chatgpt|devin|gemini|aider|jules|windsurf|openhands)';

/** Email addresses that only an agent commits with. */
const AGENT_EMAILS = [
  /@anthropic\.com$/i,
  /@openai\.com$/i,
  /^cursoragent@cursor\.com$/i,
  /\+copilot@users\.noreply\.github\.com$/i,
  /\+(?:claude|devin-ai-integration|google-labs-jules|chatgpt-codex-connector)\[bot\]@users\.noreply\.github\.com$/i,
];

/** Names that only an agent commits with. A person's own name is never matched by a substring. */
const AGENT_NAMES =
  /^(?:claude|claude code|claude\[bot\]|copilot|copilot-swe-agent(?:\[bot\])?|cursor agent|cursor\[bot\]|devin-ai-integration\[bot\]|google-labs-jules\[bot\]|chatgpt-codex-connector\[bot\]|openhands)$/i;

const MESSAGE_RULES = [
  {
    why: 'co-author trailer naming an AI agent',
    pattern: new RegExp(`^\\s*(?:co-authored-by|assisted-by|generated-by):.*\\b${AGENTS}\\b`, 'im'),
  },
  {
    why: 'agent session trailer',
    pattern: /^\s*(?:claude|agent|copilot|codex)-session(?:-url)?:/im,
  },
  { why: 'agent session link', pattern: /https?:\/\/claude\.ai\/(?:code|chat)\b/i },
  {
    why: '"Generated with …" signature',
    pattern: new RegExp(
      `(?:generated|created|written) (?:with|by) \\[?${AGENTS}\\b|🤖 Generated`,
      'i',
    ),
  },
];

const AGENT_BRANCH = /^(?:claude|copilot|cursor|codex|devin|jules|aider)\//i;

export function checkIdentity({ name, email }, role = 'author') {
  const agent =
    AGENT_NAMES.test(name.trim()) || AGENT_EMAILS.some((pattern) => pattern.test(email.trim()));
  return agent ? [`${role} is an AI agent identity: ${name} <${email}>`] : [];
}

export function checkMessage(message) {
  // Lines git drops from the message ("# …") are not part of the commit.
  const text = message.replace(/^#.*$/gm, '');
  return MESSAGE_RULES.filter(({ pattern }) => pattern.test(text)).map(({ why }) => why);
}

export function checkBranch(name) {
  return AGENT_BRANCH.test(name) ? [`branch name carries an agent prefix: ${name}`] : [];
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

const identityFrom = (ident) => {
  const [, name = '', email = ''] = /^(.*?) <(.*?)>/.exec(ident) ?? [];
  return { name, email };
};

function checkRange(range) {
  const log = git('log', '--format=%H%x1f%an%x1f%ae%x1f%cn%x1f%ce%x1f%B%x1e', range);
  return log
    .split('\x1e')
    .map((entry) => entry.replace(/^\n/, ''))
    .filter(Boolean)
    .flatMap((entry) => {
      const [sha, an, ae, cn, ce, body = ''] = entry.split('\x1f');
      return [
        ...checkIdentity({ name: an, email: ae }, 'author'),
        ...checkIdentity({ name: cn, email: ce }, 'committer'),
        ...checkMessage(body),
      ].map((problem) => `${sha.slice(0, 9)}: ${problem}`);
    });
}

function run([mode, argument]) {
  switch (mode) {
    case 'identity':
      return [
        ...checkIdentity(identityFrom(git('var', 'GIT_AUTHOR_IDENT')), 'author'),
        ...checkIdentity(identityFrom(git('var', 'GIT_COMMITTER_IDENT')), 'committer'),
      ];
    case 'commit-msg':
      return checkMessage(readFileSync(argument, 'utf8'));
    case 'branch':
      return checkBranch(argument ?? git('branch', '--show-current'));
    case 'range':
      return checkRange(argument);
    case 'text':
      return checkMessage(process.env[argument] ?? '');
    default:
      return [`unknown mode: ${String(mode)}`];
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const problems = run(process.argv.slice(2));
  if (problems.length > 0) {
    console.error('✖ attribution check failed (see AGENTS.md, "Git identity"):');
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }
}
