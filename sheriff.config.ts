import { noDependencies, sameTag, type SheriffConfig } from '@softarc/sheriff-core';

/**
 * Architecture rules, checked by ESLint on every file (like ArchUnit, but at edit time).
 *
 * Every folder below with an index.ts is a MODULE; its index.ts is the public API.
 * Importing a file inside another module directly (a "deep import") is an error.
 *
 *   src/app/
 *     core/                      app-wide singletons (interceptors, error handling)
 *     shared/ui/  shared/util/   reusable, feature-agnostic code
 *     features/<feature>/
 *       feature/                 routed pages ("smart" components)
 *       ui/                      presentational components (input/output only)
 *       data/                    API services, Zod schemas, stores
 *       util/                    pure helpers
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
    // app.ts, app.config.ts and app.routes.ts may wire everything together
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
