import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { CATEGORIES } from '../src/lib/categories';
import { isVisibleProject, previewImages, usedCategories, type Project } from '../src/lib/project-model';

const dir = join(process.cwd(), 'src/data/projects');
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));
const BLOCKS = ['hero', 'intro', 'zoom', 'pinned', 'fan', 'wide', 'text', 'section', 'stats', 'reels', 'gallery'];

test('every project file is valid: category, status and block types are known', () => {
  assert.ok(files.length > 0);
  for (const file of files) {
    const data = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    assert.ok(CATEGORIES.includes(data.category), `${file}: unknown category ${data.category}`);
    assert.ok([undefined, 'draft', 'ready'].includes(data.status), `${file}: bad status ${data.status}`);
    for (const block of data.landing?.value?.blocks ?? []) assert.ok(BLOCKS.includes(block.discriminant), `${file}: unknown block ${block.discriminant}`);
  }
});

test('stats blocks hold two to five items, section blocks have a subheading and text', () => {
  for (const file of files) {
    const data = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    for (const block of data.landing?.value?.blocks ?? []) {
      if (block.discriminant === 'stats') assert.ok(block.value.items.length >= 2 && block.value.items.length <= 5, `${file}: stats needs 2 to 5 numbers`);
      if (block.discriminant === 'section') assert.ok(block.value.heading && block.value.text, `${file}: a section needs a subheading and text`);
      if (block.discriminant === 'section' && block.value.image) assert.ok(block.value.alt, `${file}: a section picture needs alt text`);
    }
  }
});

test('a project without a status stays published, a draft is hidden outside development', () => {
  assert.equal(isVisibleProject({}), true);
  assert.equal(isVisibleProject({ status: 'ready' }), true);
  assert.equal(isVisibleProject({ status: 'draft' }), false);
  assert.equal(isVisibleProject({ status: 'draft' }, true), true);
});

test('the Design systems category exists once, for the admin and for the site', () => {
  assert.ok(CATEGORIES.includes('Design systems'));
  assert.equal(new Set(CATEGORIES).size, CATEGORIES.length);
});

test('previewImages sees the picture of a story section and ignores numbers', () => {
  const project = {
    slug: 'p', title: 'P', category: 'Design systems', order: 1, summary: '', description: '', cover: '/cover.webp', coverVideo: '', gallery: [],
    landing: { discriminant: true, value: { theme: { discriminant: 'dark' }, blocks: [
      { discriminant: 'stats', value: { items: [{ value: '1', label: 'a' }, { value: '2', label: 'b' }] } },
      { discriminant: 'section', value: { heading: 'h', text: 't', image: '/section.webp', alt: 'x' } },
    ] } },
  } as unknown as Project;
  assert.deepEqual(previewImages(project), ['/section.webp']);
});

test('a category with no project is not offered as a filter or a row', () => {
  assert.deepEqual(usedCategories([{ category: 'Illustration' }, { category: 'Branding' }, { category: 'Branding' }]), ['Branding', 'Illustration']);
  assert.deepEqual(usedCategories([]), []);
});
