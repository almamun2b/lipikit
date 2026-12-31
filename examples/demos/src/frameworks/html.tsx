import { useEffect, useRef } from 'react';

/** Puts the web component on this page. The code to copy is the HTML file beside it. */
export function HtmlEditor() {
  const place = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = place.current;
    let gone = false;
    void import('lipikit/element').then(() => {
      if (gone || !host) return;
      const editor = document.createElement('lipikit-editor');
      editor.setAttribute('preset', 'basic');
      editor.setAttribute('label', 'Body');
      editor.setAttribute('value', '<p>This is a web component.</p>');
      host.replaceChildren(editor);
    });
    return () => {
      gone = true;
      host?.replaceChildren();
    };
  }, []);
  return <div ref={place} />;
}
