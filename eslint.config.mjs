import { dirname } from 'path';
import { fileURLToPath } from 'url';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const eslintConfig = [
  {
    ignores: ['.next/**', 'node_modules/**', 'next-env.d.ts'],
  },
  ...nextVitals,
  ...nextTypescript,
  {
    plugins: {
      project: {
        rules: {
          'no-comments': {
            create(context) {
              return {
                Program() {
                  for (const comment of context.sourceCode.getAllComments()) {
                    context.report({
                      loc: comment.loc,
                      message: 'Keep explanations in documentation, not source comments.',
                    });
                  }
                },
              };
            },
          },
        },
      },
    },
    rules: {
      '@next/next/no-img-element': 'off',
      'project/no-comments': 'error',
    },
    settings: {
      next: {
        rootDir: __dirname,
      },
    },
  },
];

export default eslintConfig;
