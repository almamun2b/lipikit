import { revalidatePath } from 'next/cache';
import { highlightCode, publishable, wrapTables } from 'lipikit/server';

import { clean } from './clean';
import { Editor } from './editor';

// Stands in for your database.
let saved = '<p>Hello</p>';

export const dynamic = 'force-dynamic';

export default function Page() {
  async function publish(form: FormData) {
    'use server';
    saved = clean(String(form.get('body')));
    revalidatePath('/');
  }

  // Without unanswered suggestions and the marks of comments, which are for the writers only.
  const shown = wrapTables(highlightCode(publishable(saved)));

  return (
    <main>
      <h1>Lipikit with Next.js</h1>
      <form action={publish}>
        <Editor initial={saved} />
        <button type="submit">Publish</button>
      </form>
      <h2>Published</h2>
      <article className="lipikit-content" dangerouslySetInnerHTML={{ __html: shown }} />
    </main>
  );
}
