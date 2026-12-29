import { KolomEditor } from 'kolom';
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';

import 'kolom/styles.css';

function App() {
  const [body, setBody] = useState('<p>Hello</p>');
  return (
    <>
      <h1>Kolom with Vite and React</h1>
      <KolomEditor label="Body" preset="blog" value={body} onChange={setBody} />
      <pre>{body}</pre>
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
