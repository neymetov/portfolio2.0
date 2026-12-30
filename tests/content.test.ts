import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { CATEGORIES } from '../src/lib/categories';
import { isVisibleProject, usedCategories } from '../src/lib/project-model';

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

test('a category with no project is not offered as a filter or a row', () => {
  assert.deepEqual(usedCategories([{ category: 'Illustration' }, { category: 'Branding' }, { category: 'Branding' }]), ['Branding', 'Illustration']);
  assert.deepEqual(usedCategories([]), []);
});
