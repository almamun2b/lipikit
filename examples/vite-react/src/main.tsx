import { LipikitEditor } from 'lipikit';
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';

import 'lipikit/styles.css';

function App() {
  const [body, setBody] = useState('<p>Hello</p>');
  return (
    <>
      <h1>Lipikit with Vite and React</h1>
      <LipikitEditor label="Body" preset="blog" value={body} onChange={setBody} />
      <pre>{body}</pre>
    </>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
