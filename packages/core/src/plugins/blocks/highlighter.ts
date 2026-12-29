import bash from 'highlight.js/lib/languages/bash';
import css from 'highlight.js/lib/languages/css';
import graphql from 'highlight.js/lib/languages/graphql';
import ini from 'highlight.js/lib/languages/ini';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import php from 'highlight.js/lib/languages/php';
import plaintext from 'highlight.js/lib/languages/plaintext';
import python from 'highlight.js/lib/languages/python';
import sql from 'highlight.js/lib/languages/sql';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import yaml from 'highlight.js/lib/languages/yaml';
import { createLowlight } from 'lowlight';

/**
 * The grammars that come with the editor (`toml` is an alias of `ini`). Register more on this
 * object and list them in `content.codeLanguages`.
 */
export const lowlight = createLowlight({
  bash,
  css,
  graphql,
  ini,
  javascript,
  json,
  php,
  plaintext,
  python,
  sql,
  typescript,
  xml,
  yaml,
});
