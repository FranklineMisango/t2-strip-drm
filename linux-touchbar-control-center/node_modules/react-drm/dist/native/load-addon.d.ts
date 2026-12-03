/**
 * Locate and require <pkgroot>/build/{Release,Debug}/drm_backend.node.
 *
 * Walks up from this module so it works regardless of where the JS runs from:
 *   dev (tsx):      src/native/load-addon.ts      → ../../build
 *   production:     dist/src/native/load-addon.js  → ../../../build
 * The compiled addon always lives at the package root's build/ dir; only the
 * depth from __dirname differs, so we search ancestors instead of hardcoding it.
 */
export declare function loadAddon(): unknown;
