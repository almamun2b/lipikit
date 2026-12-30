import { grammars } from './grammars';
import { lowlight as empty } from './lowlight';

/** The same object as in `@lipikit/core`, with every grammar in it from the start. */
export const lowlight = empty;
lowlight.register(grammars);
