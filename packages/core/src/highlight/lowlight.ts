import { createLowlight } from 'lowlight';

/**
 * What colours code. The editor adds its own grammars when a text first needs one. Register more on
 * this object and list them in `content.codeLanguages`.
 */
export const lowlight = createLowlight();
