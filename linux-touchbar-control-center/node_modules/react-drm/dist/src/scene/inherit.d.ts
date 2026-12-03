/**
 * CSS-like style inheritance pass for react-drm.
 *
 * Walks the scene tree top-down and stamps `_inherited` on each TextNode
 * so that measureText and serialize can resolve the effective fontFamily,
 * fontSize, and text color without each doing an ancestor walk.
 *
 * Inherited properties (matching CSS):
 *  - font-family  (falls back to 'sans-serif' at root)
 *  - font-size    (falls back to 16 at root)
 *  - color        (text color only; Box.color is background, NOT inherited)
 *
 * A Box's `style.fontFamily`, `style.fontSize`, and `style.color` (text
 * color, distinct from the Box `color` prop which is background) establish
 * an inherited value for descendants.  A child Text that explicitly sets
 * its own value wins; otherwise it receives the nearest ancestor's value.
 */
import type { SceneNode, RootContainer } from './types';
export declare function resolveInheritance(root: SceneNode | RootContainer): void;
