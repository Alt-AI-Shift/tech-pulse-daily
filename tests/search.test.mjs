import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/assets/search.js';
import { loadPosts } from '../lib/content.mjs';
import { searchJson } from '../lib/templates.mjs';

const { make, mark, excerpt } = globalThis.tpdSearch;
const show = (text, terms) => mark(text, terms).map(([s, hit]) => (hit ? `[${s}]` : s)).join('');

/* What people type, and the results that may come first. An empty list means nothing should be found.
   Runs on the posts that were here when it was written, so a new post cannot break it. */
const PW = 'playwright-ai-test-agents', SOUND = 'claude-sound-effects-3-free-tools', FREE = 'free-app-stack', CUTS = 'ai-washing-qa-layoffs', CRISIS = 'ai-testing-crisis',
  SKILLS = 'fewer-agents-more-skills', CHECKS = 'ai-code-who-checks', SLEEP = 'agents-never-sleep', DISPATCH = 'dispatch-retirement', WEEKEND = 'ai-agents-weekend-projects', WELCOME = 'welcome';
const queries = [
  // plain words, any case
  ['playwright', PW], ['PLAYWRIGHT healer', PW], ['welcome', WELCOME], ['dispatch', DISPATCH], ['openai', SLEEP], ['critical thinking', CRISIS], ['claude code', SOUND], ['french', 'french-learning-hub'], ['raspberry pi', 'wrux'], ['qa', CUTS],
  // singular, plural and other endings
  ['guardrail', SLEEP], ['guardrails', SLEEP], ['layoff', CUTS], ['agents skill', SKILLS], ['agent skills', SKILLS], ['broken test', PW], ['upscaling images', 'image-upscaler'],
  // hyphens, tags and joined words
  ['self healing', WEEKEND], ['self-healing', WEEKEND], ['selfhealing', WEEKEND], ['github-actions', WEEKEND], ['open ai', SLEEP], ['play wright', PW], ['lay offs', CUTS], ['#ai-agents', PW, SKILLS, SLEEP, WEEKEND],
  // short forms and symbols
  ['e2e', WEEKEND, FREE], ['$0', FREE, WEEKEND], ['$6m', CRISIS], ['sfx', SOUND], ['c#'], ['.*'], ['('], ['[a-z]+'], ['\\'],
  // typos and accents
  ['playright', PW], ['playwrihgt', PW], ['suabase', FREE], ['cluade sound', SOUND], ['agnets never sleep', SLEEP], ['skils', SKILLS], ['pláywright', PW],
  // words from different places in one post
  ['gallup layoffs', CUTS], ['anthropic skills', SKILLS], ['datadog merge', CHECKS], ['vercel free', FREE], ['wrist watch', 'wrux'],
  // whole questions
  ['how to test ai agents', SLEEP, PW], ['who checks it?', CHECKS], ['when does dispatch turn off', DISPATCH],
  // not all words are on the site: the closest post
  ['playwright cypress', PW], ['dispatch shut down', DISPATCH],
  // filler words and extra words do not push the right post out
  ['why did my dispatch stop working', DISPATCH], ['dispatch replacement', DISPATCH], ['are layoffs really because of ai', CUTS], ['difference between mcp and skills', SKILLS],
  // not on the site: no guess from a word that only looks alike
  ['rust'], ['jest'], ['react'], ['x'.repeat(5000)],
];
const posts = (await loadPosts()).filter((p) => queries.some((q) => q.includes(p.slug)));
const PROJECTS = ['wrux', 'french-learning-hub'];
const items = JSON.parse(searchJson(posts, [{ id: 'image-upscaler', name: 'image-upscaler', description: 'Upscale images (2x/3x/4x) attached in chat or from a folder, using AI super-resolution.' }])).filter((x) => x.type !== 'Project' || PROJECTS.some((id) => x.url.endsWith(id)));
const site = make(items);
const idOf = (item) => item.url.match(/([^/#]+)\/?$/)[1].replace(/^skill-/, '');
const known = new Set(items.map(idOf));
for (const [query, ...want] of queries) {
  test(`search: ${query.slice(0, 30)}`, { skip: want.length > 0 && !want.some((w) => known.has(w)) }, () => {
    const first = site.find(query).hits[0];
    if (want.length) assert.ok(first && want.includes(idOf(first)), `first result is ${first && idOf(first)}`);
    else assert.equal(first, undefined);
  });
}

test('every section in the search data is a heading in its post', () => {
  for (const p of posts) {
    const { parts } = items.find((x) => idOf(x) === p.slug);
    assert.deepEqual(parts.map((x) => x[0]).filter(Boolean), p.headings.map((h) => h.id));
  }
});

const small = make([
  { title: 'Trust the script', tags: 'type-script', sum: 'About JavaScript and libraries.', parts: [['', '', 'Intro words.'], ['setup', 'Set up the tool', 'Run the healer first.'], ['sources', 'Sources', 'The healer docs.']] },
  { title: 'Agents', tags: 'ai', sum: 'It can explain and maintain itself.', parts: [] },
]);
test('short words match whole words, not letters inside them', () => {
  assert.deepEqual(small.find('ai').hits.map((h) => h.title), ['Agents']);
  assert.deepEqual(small.find('ip').hits, []);
});
test('a corrected word and a partial match are reported', () => {
  assert.equal(small.find('agnets').fixed, 'agents');
  assert.equal(small.find('agents').fixed, '');
  assert.deepEqual(small.find('agnets', { guess: false }).hits, []);
  assert.equal(small.find('agents kubernetes').partial, true);
  assert.equal(small.find('library').partial, false);
});
test('a result points to the section that has the word', () => {
  const { hits, terms } = small.find('healer');
  assert.deepEqual(small.about(hits[0], terms), { id: 'setup', heading: 'Set up the tool', text: 'Run the healer first.' });
  const title = small.find('trust');
  assert.equal(small.about(title.hits[0], title.terms).id, '');
});
test('marks keep the original text, with accents and symbols', () => {
  const { terms } = small.find('script');
  assert.equal(show('Script, JavaScript & <b>scripts</b>', terms), '[Script], Java[Script] & <b>[script]s</b>');
  for (const text of ['Çafé İstanbul résumé 👍 script', '', 'a']) assert.equal(mark(text, terms).map(([s]) => s).join(''), text);
});
test('excerpts are cut between words and show the match', () => {
  const { terms } = small.find('healer');
  const text = `${'one two three '.repeat(30)}healer ${'four five six '.repeat(30)}`.trim();
  const cut = excerpt(text, terms);
  assert.match(cut, /^\u2026(one|two|three) .*\bhealer\b.* (four|five|six)\u2026$/);
  assert.ok(cut.length <= 152);
  assert.equal(excerpt('Short text with healer.', terms), 'Short text with healer.');
  assert.match(excerpt(`${'one two three '.repeat(30)}healer end.`, terms), /healer end\.$/);
});
