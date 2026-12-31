import { LipikitEditor } from 'lipikit';

import type { DemoProps } from '../demo';

import { productCard } from './plugin';
import './product-card.css';

export function ProductCardExample({ locale, onChange }: DemoProps) {
  return (
    <LipikitEditor
      label="Body"
      locale={locale}
      plugins={[productCard]}
      toolbar="bold italic | productCard"
      icons={{ product: <span aria-hidden="true">🛍️</span> }}
      defaultValue="<p>Type / here, or press the button.</p>"
      onChange={onChange}
    />
  );
}
