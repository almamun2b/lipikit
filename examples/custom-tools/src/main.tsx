import { StrictMode, useEffect, useState, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';

import type { LipikitEditorProps } from 'lipikit';
import 'lipikit/styles.css';

import './page.css';
import { ButtonExample } from './recipes/01-button';
import { ToggleMarkExample } from './recipes/02-toggle-mark';
import { DropdownExample } from './recipes/03-dropdown';
import { FormExample } from './recipes/04-form';
import { DialogAndPanelExample } from './recipes/05-dialog-and-panel';
import { ProductCardExample } from './recipes/06-product-card';
import { StatusItemExample } from './recipes/07-status-item';
import { OverrideExample } from './recipes/08-override';
import { AdaptersExample } from './recipes/09-adapters';

interface Recipe {
  id: string;
  title: string;
  about: string;
  Example: ComponentType<LipikitEditorProps>;
}

const RECIPES: Recipe[] = [
  {
    id: '01-button',
    title: 'A button',
    about: 'Puts in today’s date. Also Ctrl+Shift+D.',
    Example: ButtonExample,
  },
  {
    id: '02-toggle-mark',
    title: 'On and off',
    about: 'Marks the selected words as a key to press. It can’t be used in code, and says so.',
    Example: ToggleMarkExample,
  },
  {
    id: '03-dropdown',
    title: 'A list',
    about: 'Ready answers in a list, and a row of your own under the link button.',
    Example: DropdownExample,
  },
  {
    id: '04-form',
    title: 'A small form',
    about: 'A window with fields and checks, without writing any component.',
    Example: FormExample,
  },
  {
    id: '05-dialog-and-panel',
    title: 'Your own parts',
    about: 'A window, a panel behind ▾ and a control in the bar, drawn by your React components.',
    Example: DialogAndPanelExample,
  },
  {
    id: '06-product-card',
    title: 'A whole feature',
    about: 'A new kind of block: with a button, the / menu, two languages, the server and a test.',
    Example: ProductCardExample,
  },
  {
    id: '07-status-item',
    title: 'In the status line',
    about: 'Shows how many letters are left, in the line under the text.',
    Example: StatusItemExample,
  },
  {
    id: '08-override',
    title: 'Change what is there',
    about: 'Another link button, other shortcuts and other words.',
    Example: OverrideExample,
  },
  {
    id: '09-adapters',
    title: 'Your server',
    about: 'Uploads, your media library and @ mentions.',
    Example: AdaptersExample,
  },
];

const inAddress = () => RECIPES.find(({ id }) => `#${id}` === location.hash) ?? RECIPES[0]!;

function App() {
  const [{ id, title, about, Example }, setRecipe] = useState(inAddress);
  const [locale, setLocale] = useState<'en' | 'bn'>('en');
  const [html, setHtml] = useState('');
  useEffect(() => {
    const follow = () => {
      setHtml('');
      setRecipe(inAddress());
    };
    addEventListener('hashchange', follow);
    return () => removeEventListener('hashchange', follow);
  }, []);
  return (
    <main>
      <h1>Your own tools in Lipikit</h1>
      <nav aria-label="Recipes">
        <ul>
          {RECIPES.map((recipe) => (
            <li key={recipe.id}>
              <a href={`#${recipe.id}`} aria-current={recipe.id === id ? 'page' : undefined}>
                {recipe.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <h2>{title}</h2>
      <p>{about}</p>
      <p>
        Its code is <code>src/recipes/{id}</code>.{' '}
        <button type="button" onClick={() => setLocale(locale === 'en' ? 'bn' : 'en')}>
          {locale === 'en' ? 'বাংলা' : 'English'}
        </button>
      </p>
      <Example key={id} locale={locale} onChange={setHtml} />
      <h3>HTML</h3>
      <pre data-testid="html">{html}</pre>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
