import { revalidatePath } from 'next/cache';
import { highlightCode, sanitize, wrapTables } from 'kolom/server';

import { Editor } from './editor';

// Stands in for your database.
let saved = '<p>Hello</p>';

export const dynamic = 'force-dynamic';

export default function Page() {
  async function publish(form: FormData) {
    'use server';
    // What a browser sends is never trusted.
    saved = sanitize(String(form.get('body')));
    revalidatePath('/');
  }

  return (
    <main>
      <h1>Kolom with Next.js</h1>
      <form action={publish}>
        <Editor initial={saved} />
        <button type="submit">Publish</button>
      </form>
      <h2>Published</h2>
      <article
        className="kolom-content"
        dangerouslySetInnerHTML={{ __html: wrapTables(highlightCode(saved)) }}
      />
    </main>
  );
}
