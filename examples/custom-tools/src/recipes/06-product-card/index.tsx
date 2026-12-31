import { LipikitEditor, type LipikitEditorProps } from 'lipikit';

import { productCard } from './plugin';
import './product-card.css';

export function ProductCardExample(props: LipikitEditorProps) {
  return (
    <LipikitEditor
      label="Body"
      plugins={[productCard]}
      toolbar="bold italic | productCard"
      icons={{ product: <span aria-hidden="true">🛍️</span> }}
      defaultValue="<p>Type / here, or press the button.</p>"
      {...props}
    />
  );
}
