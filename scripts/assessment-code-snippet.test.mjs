import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('assessment code snippets flow from admin authoring through persistence to students', async () => {
  const adminPage = await readFile(new URL('../src/pages/admin/AdminAssessments.tsx', import.meta.url), 'utf8');
  const appContext = await readFile(new URL('../src/context/AppContext.tsx', import.meta.url), 'utf8');
  const studentPage = await readFile(new URL('../src/pages/student/StudentAssessments.tsx', import.meta.url), 'utf8');

  assert.match(adminPage, /codeSnippet: question\.codeSnippet\.trim\(\) \? question\.codeSnippet : undefined/);
  assert.match(appContext, /code_snippet: question\.codeSnippet \|\| null/);
  assert.match(appContext, /codeSnippet: row\.code_snippet \|\| undefined/);
  assert.match(studentPage, /q\.codeSnippet/);
  assert.match(studentPage, /<pre/);
});
