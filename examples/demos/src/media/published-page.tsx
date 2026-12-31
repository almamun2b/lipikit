import { LipikitEditor } from 'lipikit';
import { highlightCode, sanitize, withHeadingIds, wrapTables } from 'lipikit/server';
import { useState } from 'react';

import 'lipikit/content.css';

const START =
  '<h2>The page your readers see</h2><p class="lede">Change the text above.</p>' +
  '<pre><code class="language-js">const page = sanitize(html);</code></pre>';

/** Do this on your server: what a browser sends can't be trusted. */
const publish = (html: string) => wrapTables(highlightCode(withHeadingIds(sanitize(html)).html));

export function PublishedPage() {
  const [html, setHtml] = useState(START);
  return (
    <>
      <LipikitEditor preset="blog" label="Body" value={html} onChange={setHtml} />
      <article
        className="lipikit-content"
        aria-label="Published page"
        dangerouslySetInnerHTML={{ __html: publish(html) }}
      />
    </>
  );
}
