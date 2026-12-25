import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { project } from './helpers.mjs';

// Answers for the two GitHub addresses come from this file instead of the network.
const fake = (answers) => `const answers = ${JSON.stringify(answers)}; const seen = {};
globalThis.fetch = async (url) => {
  const key = Object.keys(answers).find((k) => String(url).includes(k));
  const list = [answers[key] ?? 404].flat(); const a = list[Math.min(seen[key] = (seen[key] ?? -1) + 1, list.length - 1)];
  if (a === 'down') throw new TypeError('fetch failed');
  return typeof a === 'number' ? new Response('no', { status: a }) : new Response(a);
};`;
const folders = (...names) => JSON.stringify([...names.map((name) => ({ name, type: 'dir' })), { name: 'README.md', type: 'file' }]);
const skill = (name, description = 'Does it.') => `---\nname: ${name}\ndescription: ${description}\n---\n`;
const before = '[\n  {\n    "id": "one",\n    "name": "one",\n    "description": "Old.",\n    "mascot": "notebook"\n  }\n]\n';

function setup(t) {
  const p = project(t);
  p.write('content/skills.json', before);
  return {
    ...p,
    list: () => JSON.parse(readFileSync(p.file('content/skills.json'), 'utf8')),
    sync: (answers, env = {}) => { p.write('fake.mjs', fake(answers)); return p.run('scripts/sync-skills.mjs', { node: ['--import', p.file('fake.mjs')], env: { SYNC_RETRY_MS: '1', ...env } }); },
  };
}

test('sync reads names and block descriptions, and keeps poses set by hand', (t) => {
  const p = setup(t);
  const r = p.sync({ '/contents/skills': folders('two', 'one', 'no-skill-file'), 'one/SKILL.md': skill('one', '>\n  Line one\n  line two'), 'two/SKILL.md': ['down', 503, skill('two')] });
  assert.equal(r.code, 0, r.out);
  assert.deepEqual(p.list(), [{ id: 'one', name: 'one', description: 'Line one line two', mascot: 'notebook' }, { id: 'two', name: 'two', description: 'Does it.' }]);
});

test('a failed, partial or empty answer changes nothing and is reported', (t) => {
  const p = setup(t);
  const cases = {
    'api down': { '/contents/skills': 'down' },
    'rate limit': { '/contents/skills': 403 },
    'one file fails': { '/contents/skills': folders('one', 'two'), 'one/SKILL.md': skill('one'), 'two/SKILL.md': 500 },
    'empty list': { '/contents/skills': '[]' },
    'no skill files': { '/contents/skills': folders('one') },
    'odd answer': { '/contents/skills': '{"message":"moved"}' },
    'not json': { '/contents/skills': '<html>' },
    'no repo': { '/contents/skills': 404 },
  };
  for (const [name, answers] of Object.entries(cases)) {
    const r = p.sync(answers);
    assert.equal(r.code, 1, name);
    assert.match(r.out, /Skills sync failed: /, name);
    assert.equal(readFileSync(p.file('content/skills.json'), 'utf8'), before, name);
  }
});

test('a deploy whose sync fails keeps the skills that were live, not the older committed list', (t) => {
  const p = setup(t);
  assert.equal(p.sync({ '/contents/skills': folders('one', 'two'), 'one/SKILL.md': skill('one'), 'two/SKILL.md': skill('two') }).code, 0);
  p.write('content/skills.json', before); // the next run starts from a fresh checkout
  assert.equal(p.sync({ '/contents/skills': 'down' }, { CI: 'true' }).code, 1);
  assert.deepEqual(p.list().map((k) => k.id), ['one', 'two']);
  // a damaged saved list falls back to the committed one
  p.write('content/skills.json', before);
  p.write('.cache/skills/skills.json', '[{');
  assert.equal(p.sync({ '/contents/skills': 'down' }, { CI: 'true' }).code, 1);
  assert.deepEqual(p.list().map((k) => k.id), ['one']);
  assert.ok(!existsSync(p.file('content/skills.json.tmp')));
});
