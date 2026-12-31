/**
 * Type-checks the `ts` and `tsx` samples of the guides and READMEs. A sample may leave out imports and use
 * names of the reader's own app, such as `upload`; what it takes from Lipikit has to exist and
 * fit. Samples with `file=…` are files of `examples/`, which are checked there.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import ts from 'typescript';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DOCS = join(ROOT, 'apps/docs');

// "Cannot find name", its "did you mean", an unknown short property, and an unknown namespace.
const OWN_NAMES = new Set([2304, 2552, 18004, 2503]);

const { config } = ts.readConfigFile(join(ROOT, 'tsconfig.base.json'), ts.sys.readFile);
const { options } = ts.convertCompilerOptionsFromJson(
  { ...config.compilerOptions, noImplicitAny: false, verbatimModuleSyntax: false, types: ['node'] },
  ROOT,
);

const pages = ['docs', 'demos']
  .flatMap((folder) =>
    readdirSync(join(DOCS, folder), { recursive: true }).map((file) => join(DOCS, folder, file)),
  )
  .filter((file) => /\.mdx?$/.test(file) && !relative(DOCS, file).startsWith('docs/api'))
  .concat(
    join(ROOT, 'README.md'),
    readdirSync(join(ROOT, 'packages')).map((name) => join(ROOT, 'packages', name, 'README.md')),
  );

const samples = pages.flatMap((page) => {
  const text = readFileSync(page, 'utf8');
  return [...text.matchAll(/^```(tsx?)([^\n]*)\n([\s\S]*?)^```/gm)].flatMap(
    ([whole, language, meta, code], i) =>
      meta.includes('file=')
        ? []
        : [
            {
              page,
              code,
              line: text.slice(0, text.indexOf(whole)).split('\n').length,
              name: join(ROOT, 'apps/docs', `sample-${relative(ROOT, page)}-${i}.${language}`),
            },
          ],
  );
});

const program = (files) => {
  const host = ts.createCompilerHost(options);
  const { fileExists, readFile, getSourceFile } = host;
  host.fileExists = (file) => files.has(file) || fileExists(file);
  host.readFile = (file) => files.get(file) ?? readFile(file);
  host.getSourceFile = (file, ...rest) =>
    files.has(file)
      ? ts.createSourceFile(file, files.get(file), ...rest)
      : getSourceFile(file, ...rest);
  return ts.createProgram([...files.keys()], options, host);
};

/** Where a name comes from when a sample doesn't import it. The first module that has it wins. */
const SOURCES = ['lipikit', 'react', 'lipikit/server', 'lipikit/core'];
const known = new Map();
{
  const index = join(ROOT, 'apps/docs/sample-index.ts');
  const code = SOURCES.map((name, i) => `import * as m${i} from '${name}'; m${i};`).join('\n');
  const listing = program(new Map([[index, code]]));
  const checker = listing.getTypeChecker();
  listing.getSourceFile(index).forEachChild((node) => {
    if (!ts.isImportDeclaration(node)) return;
    const module = checker.getSymbolAtLocation(node.moduleSpecifier);
    if (!module) throw new Error(`The docs can't find ${node.moduleSpecifier.text}`);
    for (const { name } of checker.getExportsOfModule(module))
      if (!known.has(name)) known.set(name, node.moduleSpecifier.text);
  });
}

function completed({ code, name }) {
  // Several elements beside each other are not a program, but they are a fragment.
  const body = /^</.test(code) ? `(<>${code}</>);` : code;
  const source = ts.createSourceFile(name, body, ts.ScriptTarget.Latest, true);
  const declared = new Set();
  const used = new Set();
  const look = (node) => {
    if (ts.isIdentifier(node)) {
      const { parent } = node;
      const names =
        (ts.isVariableDeclaration(parent) ||
          ts.isFunctionDeclaration(parent) ||
          ts.isImportSpecifier(parent) ||
          ts.isImportClause(parent) ||
          ts.isBindingElement(parent) ||
          ts.isParameter(parent)) &&
        parent.name === node;
      (names ? declared : used).add(node.text);
    }
    node.forEachChild(look);
  };
  look(source);
  const imports = [...used]
    .filter((word) => known.has(word) && !declared.has(word))
    .map((word) => `import { ${word} } from '${known.get(word)}';`);
  // All on the first line, so the lines of what follows stay as they are in the guide.
  return `${imports.join(' ')} export {}; ${body}`;
}

const files = new Map(samples.map((sample) => [sample.name, completed(sample)]));
// Stylesheets, and a package the reader brings.
files.set(
  join(ROOT, 'apps/docs/sample-modules.d.ts'),
  "declare module '*.css';\ndeclare module 'y-websocket';",
);
const checked = program(files);
const problems = samples.flatMap(({ name, page, line }) => {
  const source = checked.getSourceFile(name);
  return [...checked.getSyntacticDiagnostics(source), ...checked.getSemanticDiagnostics(source)]
    .filter(({ code, messageText }) => {
      const text = ts.flattenDiagnosticMessageText(messageText, '\n');
      return !OWN_NAMES.has(code) && !(code === 2307 && /module '\.{1,2}\//.test(text));
    })
    .map(({ start = 0, messageText }) => {
      const at = line + 1 + source.getLineAndCharacterOfPosition(start).line;
      return `${relative(ROOT, page)}:${at} ${ts.flattenDiagnosticMessageText(messageText, '\n  ')}`;
    });
});

if (problems.length) {
  console.error(`${problems.join('\n')}\n\n${problems.length} problem(s) in the samples.`);
  process.exit(1);
}
console.log(
  `${samples.length} samples of ${new Set(samples.map(({ page }) => page)).size} pages fit.`,
);
