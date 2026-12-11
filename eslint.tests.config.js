// Focused lint for test quality ONLY (separate from the style lint in
// eslint.config.js). Bans tests that cannot fail. See TESTING-PLAN.md Phase 4c.
//   pnpm lint:tests
import tsParser from '@typescript-eslint/parser';
import vitest from '@vitest/eslint-plugin';

export default [
  { ignores: [`**/node_modules/**`, `**/dist/**`] },
  {
    files: [`packages/*/tests/**/*.ts`],
    languageOptions: { parser: tsParser },
    plugins: { vitest },
    rules: {
      // A test with no assertion proves nothing. Add helper names here if a
      // helper wraps expect() (e.g. `close`).
      'vitest/expect-expect': [`error`, { assertFunctionNames: [`expect`, `expect*`, `assert*`, `close`] }],
      'vitest/no-conditional-expect': `error`,
      'vitest/no-identical-title': `error`,
      'vitest/no-focused-tests': `error`,
      'vitest/no-disabled-tests': `error`,
      'vitest/valid-title': `error`,
      'no-restricted-syntax': [`error`,
        {
          // TypeScript already guarantees these; assert the value instead.
          selector: `CallExpression[callee.property.name='toBe'][arguments.0.value=/^(number|function|string|boolean|object)$/] > MemberExpression > CallExpression[callee.name='expect'] > UnaryExpression[operator='typeof']`,
          message: `Don't assert typeof on a statically-typed value; assert the actual value.`,
        },
        {
          selector: `CallExpression[callee.property.name='toBeDefined']`,
          message: `toBeDefined() can't fail on a typed value; assert the value (toEqual/toBe/toBeCloseTo).`,
        },
      ],
    },
  },
];
