// @ts-check
// ESLint flat config: TypeScript, Angular, RxJS, architecture (Sheriff), file naming
// (Angular style guide) and directive-comment hygiene. Formatting is Prettier's job, so
// eslint-config-prettier goes last and switches off any rule that would fight it.
import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';
import angular from 'angular-eslint';
import rxjsX from 'eslint-plugin-rxjs-x';
import sheriff from '@softarc/eslint-plugin-sheriff';
import { importX } from 'eslint-plugin-import-x';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import checkFile from 'eslint-plugin-check-file';
import globals from 'globals';
import comments from '@eslint-community/eslint-plugin-eslint-comments/configs';
import prettier from 'eslint-config-prettier';

export default defineConfig([
  {
    ignores: [
      'dist/',
      '.angular/',
      'coverage/',
      'reports/',
      'playwright-report/',
      'test-results/',
      '.lighthouseci/',
      '.stryker-tmp/',
    ],
  },

  {
    // An eslint-disable comment that no longer suppresses anything is an error.
    linterOptions: { reportUnusedDisableDirectives: 'error', reportUnusedInlineConfigs: 'error' },
  },

  // ---------------------------------------------------------------- TypeScript
  {
    files: ['src/**/*.ts'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.strictTypeChecked, // type-aware: uses the compiler's knowledge
      tseslint.configs.stylisticTypeChecked,
      angular.configs.tsRecommended,
      rxjsX.configs.strict,
      sheriff.configs.all, // module boundaries + dependency rules (sheriff.config.ts)
      comments.recommended,
    ],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: { 'import-x': importX },
    settings: {
      ...importX.flatConfigs.typescript.settings,
      'import-x/resolver-next': [createTypeScriptImportResolver()],
    },
    processor: angular.processInlineTemplates,
    rules: {
      '@angular-eslint/component-selector': [
        'error',
        { type: 'element', prefix: 'app', style: 'kebab-case' },
      ],
      '@angular-eslint/directive-selector': [
        'error',
        { type: 'attribute', prefix: 'app', style: 'camelCase' },
      ],

      // Modern Angular only: signals, inject(), OnPush, host metadata
      '@angular-eslint/prefer-signals': 'error',
      '@angular-eslint/prefer-output-emitter-ref': 'error',
      '@angular-eslint/prefer-output-readonly': 'error',
      '@angular-eslint/prefer-on-push-component-change-detection': 'error',
      '@angular-eslint/prefer-host-metadata-property': 'error',
      '@angular-eslint/no-uncalled-signals': 'error',
      '@angular-eslint/computed-must-return': 'error',
      '@angular-eslint/no-async-lifecycle-method': 'error',
      '@angular-eslint/no-lifecycle-call': 'error',
      '@angular-eslint/no-implicit-take-until-destroyed': 'error',
      '@angular-eslint/use-component-view-encapsulation': 'error',
      '@angular-eslint/consistent-component-styles': 'error',
      '@angular-eslint/relative-url-prefix': 'error',
      // Experimental / developer-preview APIs are allowed only with an explicit,
      // explained eslint-disable comment (see require-description below).
      '@angular-eslint/no-experimental': 'error',
      '@angular-eslint/no-developer-preview': 'error',

      // TypeScript extras on top of strict-type-checked
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-import-type-side-effects': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': [
        'error',
        { considerDefaultExhaustiveForUnions: true },
      ],
      '@typescript-eslint/prefer-readonly': 'error',
      // Numbers print predictably in template strings; objects and nullish values stay banned.
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
      // Re-throwing a caught error (typed `unknown`) inside catchError is legitimate
      'rxjs-x/throw-error': ['error', { allowThrowingUnknown: true }],

      // Sheriff's layer rules stop cycles BETWEEN modules; this catches cycles between
      // files inside one module (a.ts -> b.ts -> a.ts)
      'import-x/no-cycle': 'error',

      // General hygiene and size limits
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-console': ['error', { allow: ['warn', 'error'] }],
      complexity: ['error', 10],
      'max-depth': ['error', 3],
      'max-params': ['error', 4],
      'max-lines': ['error', { max: 300, skipBlankLines: true, skipComments: true }],

      // Every eslint-disable must say why: `// eslint-disable-next-line rule -- reason`
      '@eslint-community/eslint-comments/require-description': 'error',
    },
  },

  // Tests: allow the conveniences TestBed code needs
  {
    files: ['src/**/*.spec.ts'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      'max-lines': 'off',
    },
  },

  // ----------------------------------------------------------------- Templates
  {
    files: ['src/**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility],
    rules: {
      '@angular-eslint/template/button-has-type': 'error',
      '@angular-eslint/template/no-any': 'error',
      '@angular-eslint/template/no-non-null-assertion': 'error',
      '@angular-eslint/template/no-inline-styles': 'error',
      '@angular-eslint/template/no-interpolation-in-attributes': 'error',
      '@angular-eslint/template/no-positive-tabindex': 'error',
      '@angular-eslint/template/no-duplicate-attributes': 'error',
      '@angular-eslint/template/no-nested-tags': 'error',
      '@angular-eslint/template/no-empty-control-flow': 'error',
      '@angular-eslint/template/prefer-self-closing-tags': 'error',
      '@angular-eslint/template/prefer-ngsrc': 'error',
      '@angular-eslint/template/prefer-at-else': 'error',
      '@angular-eslint/template/prefer-at-empty': 'error',
      '@angular-eslint/template/prefer-contextual-for-variables': 'error',
      '@angular-eslint/template/prefer-static-string-properties': 'error',
      '@angular-eslint/template/prefer-class-binding': 'error',
      '@angular-eslint/template/conditional-complexity': ['error', { maxComplexity: 4 }],
      '@angular-eslint/template/cyclomatic-complexity': ['error', { maxComplexity: 10 }],
    },
  },

  // -------------------------------------------------------- File naming (style guide)
  // angular.dev/style-guide: kebab-case file names that match the class (ContactForm ->
  // contact-form.ts), no type suffixes. `.spec.ts` and Angular's own `app.config.ts` are the
  // only dot-suffixes allowed.
  {
    files: ['src/**/*.ts', 'src/**/*.html'],
    plugins: { 'check-file': checkFile },
    rules: {
      'check-file/filename-naming-convention': [
        'error',
        { 'src/**/*.{ts,html}': 'KEBAB_CASE' },
        { ignoreMiddleExtensions: true },
      ],
      'check-file/folder-naming-convention': ['error', { 'src/**/': 'KEBAB_CASE' }],
      'check-file/filename-blocklist': [
        'error',
        {
          '**/*.component.{ts,html}': '*.{ts,html}',
          '**/*.service.ts': '*.ts',
          '**/*.directive.ts': '*.ts',
          '**/*.page.{ts,html}': '*.{ts,html}',
          '**/*.model.ts': '*.ts',
          '**/*.schema.ts': '*-schema.ts',
          '**/*.pipe.ts': '*-pipe.ts',
          '**/*.guard.ts': '*-guard.ts',
          '**/*.interceptor.ts': '*-interceptor.ts',
          '**/*.resolver.ts': '*-resolver.ts',
          '**/*.util{,s}.ts': '*.ts',
          '**/{utils,helpers,common}.ts': '*.ts',
        },
        {
          errorMessage:
            'File "{{ target }}" matches the blocked pattern "{{ pattern }}". Angular style guide: ' +
            'name the file after its class in kebab-case (ContactForm -> contact-form.ts), with no ' +
            'type suffix and no generic name like utils.ts.',
        },
      ],
    },
  },

  // ------------------------------------------------- E2E tests and root config files
  // Type-checked like src/, but without Angular, RxJS or Sheriff rules.
  {
    files: ['e2e/**/*.ts', '*.config.ts', '*.config.mjs', 'scripts/**/*.mjs'],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
      comments.recommended,
    ],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@eslint-community/eslint-comments/require-description': 'error',
    },
  },
  {
    files: ['*.config.mjs', 'scripts/**/*.mjs'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: globals.node },
  },

  prettier,

  // ------------------------------------------------- Function style (app code)
  // Named functions are declarations; functions used as values (callbacks) stay arrows. Specs
  // keep small local arrow helpers such as `const settle = () => fixture.whenStable()`.
  {
    files: ['src/**/*.ts'],
    ignores: ['src/**/*.spec.ts'],
    rules: { 'func-style': ['error', 'declaration'] },
  },

  // ------------------------------------------------- Braces (after Prettier, which turns curly off)
  // Every if/else/for/while body gets braces, even one line: adding a second line later can't
  // silently fall outside the condition. The 'all' option is safe alongside Prettier.
  {
    files: ['src/**/*.ts', 'e2e/**/*.ts', '*.config.ts', '*.config.mjs', 'scripts/**/*.mjs'],
    rules: { curly: ['error', 'all'] },
  },
]);
