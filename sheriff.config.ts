import { noDependencies, sameTag, type SheriffConfig } from '@softarc/sheriff-core';

/**
 * Architecture rules, checked by ESLint on every file (like ArchUnit, but at edit time).
 *
 * Every folder below with an index.ts is a MODULE; its index.ts is the public API.
 * Importing a file inside another module directly (a "deep import") is an error.
 *
 *   src/app/
 *     features/contact/
 *       feature/   the form component and provideContactForm() (the feature's public API)
 *       ui/        presentational components (inputs only): LabeledField
 *       data/      the API service, Zod schemas, mapping of failures
 *       util/      pure helpers and constants: rules, texts, canonicalisation
 *
 * The `core` and `shared` entries are not used yet; they say where app-wide singletons and code
 * shared between features would go, and which rules would apply to them.
 */
export const config: SheriffConfig = {
  modules: {
    'src/app': {
      core: ['type:core'],
      'shared/<type>': ['scope:shared', 'type:<type>'],
      'features/<feature>/<type>': ['scope:<feature>', 'type:<type>'],
    },
  },
  depRules: {
    // app.ts and app.config.ts may wire everything together
    root: ['type:core', 'type:feature', 'scope:shared'],

    // Scope: a feature may use itself and shared code, never another feature
    'scope:*': [sameTag, 'scope:shared'],

    // Layers: which kinds of module each kind may depend on
    'type:feature': ['type:ui', 'type:data', 'type:util'],
    'type:ui': ['type:ui', 'type:util'],
    'type:data': ['type:util'],
    'type:util': noDependencies,
    'type:core': ['type:util'],
  },
};
