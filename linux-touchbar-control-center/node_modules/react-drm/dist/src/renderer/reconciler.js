"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.reconciler = void 0;
const react_reconciler_1 = __importDefault(require("react-reconciler"));
const constants_1 = require("react-reconciler/constants");
// JSX camelCase prop names → SVG XML attribute names
const JSX_TO_SVG_ATTR = {
    accentHeight: 'accent-height', alignmentBaseline: 'alignment-baseline',
    baselineShift: 'baseline-shift', capHeight: 'cap-height',
    className: 'class',
    clipPath: 'clip-path', clipRule: 'clip-rule',
    colorInterpolation: 'color-interpolation', colorInterpolationFilters: 'color-interpolation-filters',
    colorRendering: 'color-rendering', dominantBaseline: 'dominant-baseline',
    enableBackground: 'enable-background',
    fillOpacity: 'fill-opacity', fillRule: 'fill-rule',
    floodColor: 'flood-color', floodOpacity: 'flood-opacity',
    fontFamily: 'font-family', fontSize: 'font-size', fontSizeAdjust: 'font-size-adjust',
    fontStretch: 'font-stretch', fontStyle: 'font-style', fontVariant: 'font-variant',
    fontWeight: 'font-weight',
    glyphName: 'glyph-name',
    glyphOrientationHorizontal: 'glyph-orientation-horizontal',
    glyphOrientationVertical: 'glyph-orientation-vertical',
    horizAdvX: 'horiz-adv-x', horizOriginX: 'horiz-origin-x',
    imageRendering: 'image-rendering', letterSpacing: 'letter-spacing',
    lightingColor: 'lighting-color',
    markerEnd: 'marker-end', markerMid: 'marker-mid', markerStart: 'marker-start',
    overlinePosition: 'overline-position', overlineThickness: 'overline-thickness',
    paintOrder: 'paint-order', panose1: 'panose-1', pointerEvents: 'pointer-events',
    renderingIntent: 'rendering-intent', shapeRendering: 'shape-rendering',
    stopColor: 'stop-color', stopOpacity: 'stop-opacity',
    strikethroughPosition: 'strikethrough-position', strikethroughThickness: 'strikethrough-thickness',
    strokeDasharray: 'stroke-dasharray', strokeDashoffset: 'stroke-dashoffset',
    strokeLinecap: 'stroke-linecap', strokeLinejoin: 'stroke-linejoin',
    strokeMiterlimit: 'stroke-miterlimit', strokeOpacity: 'stroke-opacity',
    strokeWidth: 'stroke-width',
    textAnchor: 'text-anchor', textDecoration: 'text-decoration', textRendering: 'text-rendering',
    underlinePosition: 'underline-position', underlineThickness: 'underline-thickness',
    unicodeBidi: 'unicode-bidi', unicodeRange: 'unicode-range', unitsPerEm: 'units-per-em',
    vectorEffect: 'vector-effect',
    vertAdvY: 'vert-adv-y', vertOriginX: 'vert-origin-x', vertOriginY: 'vert-origin-y',
    wordSpacing: 'word-spacing', writingMode: 'writing-mode', xHeight: 'x-height',
    xlinkActuate: 'xlink:actuate', xlinkArcrole: 'xlink:arcrole',
    xlinkHref: 'href', // xlink:href is deprecated; use href
    xlinkRole: 'xlink:role', xlinkShow: 'xlink:show',
    xlinkTitle: 'xlink:title', xlinkType: 'xlink:type',
    xmlBase: 'xml:base', xmlLang: 'xml:lang', xmlSpace: 'xml:space',
};
const SKIP_SVG_PROPS = new Set(['children', 'ref', 'key', 'xmlnsXlink', 'style']);
// Inline SVG element tags (excludes 'svg' root and 'text' which is our custom element)
const SVG_TAGS = new Set([
    'animate', 'animateMotion', 'animateTransform',
    'circle', 'clipPath', 'defs', 'desc', 'ellipse',
    'feBlend', 'feColorMatrix', 'feComponentTransfer', 'feComposite', 'feConvolveMatrix',
    'feDiffuseLighting', 'feDisplacementMap', 'feDistantLight', 'feDropShadow', 'feFlood',
    'feFuncA', 'feFuncB', 'feFuncG', 'feFuncR', 'feGaussianBlur', 'feImage',
    'feMerge', 'feMergeNode', 'feMorphology', 'feOffset', 'fePointLight',
    'feSpecularLighting', 'feSpotLight', 'feTile', 'feTurbulence',
    'filter', 'foreignObject', 'g', 'image', 'line', 'linearGradient',
    'marker', 'mask', 'metadata', 'mpath', 'path', 'pattern',
    'polygon', 'polyline', 'radialGradient', 'rect', 'set', 'stop',
    'switch', 'symbol', 'textPath', 'title', 'tspan', 'use', 'view',
]);
// SVG element tags that hold text content and collide with react-drm's own
// element names ('text'). Treated as svg_el only inside an <svg> (see hostContext).
const SVG_TEXT_TAGS = new Set(['text', 'tspan', 'textPath']);
function svgTextContent(children) {
    if (typeof children === 'string')
        return children;
    if (typeof children === 'number')
        return String(children);
    if (Array.isArray(children) && children.every(c => typeof c === 'string' || typeof c === 'number')) {
        return children.join('');
    }
    return undefined;
}
function svgAttrsFromProps(props) {
    const attrs = {};
    for (const [key, val] of Object.entries(props)) {
        if (SKIP_SVG_PROPS.has(key))
            continue;
        if (val === undefined || val === null || val === false)
            continue;
        attrs[JSX_TO_SVG_ATTR[key] ?? key] = String(val);
    }
    return attrs;
}
// An svg_el's attr/text change makes the owning <svg>'s cached markup stale.
// svg_el has no direct container ref, so climb _parent to the <svg> and clear it.
function clearSvgCacheFor(el) {
    let p = el._parent;
    while (p) {
        if (p.type === 'svg') {
            p._cachedSrc = undefined;
            return;
        }
        p = p._parent;
    }
}
function nodeFromProps(type, props, inSvg = false) {
    if (inSvg && type !== 'svg' && (SVG_TAGS.has(type) || SVG_TEXT_TAGS.has(type))) {
        return {
            type: 'svg_el',
            tag: type,
            attrs: svgAttrsFromProps(props),
            children: [],
            text: SVG_TEXT_TAGS.has(type) ? svgTextContent(props.children) : undefined,
        };
    }
    if (type === 'box') {
        return {
            type: 'box',
            x: props.x,
            y: props.y,
            width: props.width,
            height: props.height,
            color: props.color ?? 'transparent',
            borderColor: props.borderColor,
            borderWidth: props.borderWidth,
            style: props.style,
            scrollX: props.scrollX,
            children: [],
        };
    }
    if (type === 'text') {
        const children = props.children;
        const text = typeof children === 'string' ? children :
            typeof children === 'number' ? String(children) :
                Array.isArray(children) ? children.join('') : '';
        return {
            type: 'text',
            x: props.x,
            y: props.y,
            color: props.color ?? 'white',
            fontSize: props.fontSize ?? 16,
            fontFamily: props.fontFamily ?? '',
            text,
            style: props.style,
            children: [],
        };
    }
    if (type === 'svg_image') {
        return {
            type: 'svg_image',
            x: props.x,
            y: props.y,
            width: props.width ?? 0,
            height: props.height ?? 0,
            src: props.src ?? '',
            style: props.style,
            children: [],
        };
    }
    if (type === 'gif_image') {
        return {
            type: 'gif_image',
            x: props.x,
            y: props.y,
            width: props.width ?? 0,
            height: props.height ?? 0,
            style: props.style,
            children: [],
        };
    }
    if (type === 'svg') {
        const w = props.width;
        const h = props.height;
        return {
            type: 'svg',
            x: props.x,
            y: props.y,
            width: typeof w === 'number' ? w : 0,
            height: typeof h === 'number' ? h : 0,
            style: props.style,
            attrs: svgAttrsFromProps(props),
            children: [],
            svgChildren: [],
        };
    }
    if (SVG_TAGS.has(type)) {
        return {
            type: 'svg_el',
            tag: type,
            attrs: svgAttrsFromProps(props),
            children: [],
        };
    }
    throw new Error(`react-drm: unknown element type "${type}". Use <Box>, <Text>, or <Svg>.`);
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
exports.reconciler = (0, react_reconciler_1.default)({
    isPrimaryRenderer: true,
    supportsMutation: true,
    supportsPersistence: false,
    supportsHydration: false,
    noTimeout: -1,
    now: Date.now,
    scheduleTimeout: setTimeout,
    cancelTimeout: clearTimeout,
    getRootHostContext: () => ({ inSvg: false }),
    getChildHostContext: (parentCtx, type) => parentCtx.inSvg || type === 'svg' ? { inSvg: true } : parentCtx,
    getPublicInstance: (instance) => instance,
    createInstance: (type, props, _root, hostContext) => nodeFromProps(type, props, hostContext.inSvg),
    createTextInstance: (text) => {
        process.stderr.write(`react-drm: raw text "${text.trim()}" detected — wrap text in <Text>\n`);
        return { type: 'text-leaf', text, children: [] };
    },
    appendInitialChild: (parent, child) => {
        if (parent.type === 'text-leaf')
            return;
        if (child.type === 'text-leaf') {
            if (parent.type === 'text')
                parent.text = child.text;
            return;
        }
        if (parent.type === 'svg') {
            child._parent = parent;
            parent.svgChildren.push(child);
            parent._cachedSrc = undefined;
            return;
        }
        if (parent.type === 'svg_el') {
            child._parent = parent;
            parent.children.push(child);
            return;
        }
        parent.children.push(child);
    },
    finalizeInitialChildren: () => false,
    prepareUpdate: (_instance, _type, _oldProps, newProps) => newProps,
    shouldSetTextContent: (type) => type === 'text',
    prepareForCommit: () => null,
    resetAfterCommit: (container) => {
        container._onCommit?.();
    },
    // Container mutations
    appendChildToContainer: (container, child) => {
        if (child.type !== 'text-leaf' && child.type !== 'svg_el')
            container.children.push(child);
    },
    insertInContainerBefore: (container, child, before) => {
        if (child.type === 'text-leaf' || child.type === 'svg_el')
            return;
        const idx = container.children.indexOf(before);
        container.children.splice(idx === -1 ? 0 : idx, 0, child);
    },
    removeChildFromContainer: (container, child) => {
        if (child.type === 'svg_el')
            return;
        const idx = container.children.indexOf(child);
        if (idx !== -1)
            container.children.splice(idx, 1);
    },
    // Instance mutations
    appendChild: (parent, child) => {
        if (parent.type === 'text-leaf' || child.type === 'text-leaf')
            return;
        if (parent.type === 'svg') {
            child._parent = parent;
            parent.svgChildren.push(child);
            parent._cachedSrc = undefined;
            return;
        }
        if (parent.type === 'svg_el') {
            child._parent = parent;
            parent.children.push(child);
            return;
        }
        parent.children.push(child);
    },
    insertBefore: (parent, child, before) => {
        if (parent.type === 'text-leaf' || child.type === 'text-leaf')
            return;
        if (parent.type === 'svg') {
            child._parent = parent;
            const arr = parent.svgChildren;
            const idx = arr.indexOf(before);
            arr.splice(idx === -1 ? 0 : idx, 0, child);
            parent._cachedSrc = undefined;
            return;
        }
        if (parent.type === 'svg_el') {
            child._parent = parent;
            const arr = parent.children;
            const idx = arr.indexOf(before);
            arr.splice(idx === -1 ? 0 : idx, 0, child);
            return;
        }
        const arr = parent.children;
        const idx = arr.indexOf(before);
        arr.splice(idx === -1 ? 0 : idx, 0, child);
    },
    removeChild: (parent, child) => {
        if (parent.type === 'text-leaf')
            return;
        if (parent.type === 'svg') {
            const arr = parent.svgChildren;
            const idx = arr.indexOf(child);
            if (idx !== -1)
                arr.splice(idx, 1);
            parent._cachedSrc = undefined;
            return;
        }
        if (parent.type === 'svg_el') {
            const arr = parent.children;
            const idx = arr.indexOf(child);
            if (idx !== -1)
                arr.splice(idx, 1);
            return;
        }
        const arr = parent.children;
        const idx = arr.indexOf(child);
        if (idx !== -1)
            arr.splice(idx, 1);
    },
    commitUpdate: (instance, updatePayload, type) => {
        if (instance.type === 'text-leaf')
            return;
        if (instance.type === 'svg_el') {
            const el = instance;
            el.attrs = svgAttrsFromProps(updatePayload);
            if (SVG_TEXT_TAGS.has(el.tag))
                el.text = svgTextContent(updatePayload.children);
            clearSvgCacheFor(el); // child attr/text changed → owning <svg> markup is stale
            return;
        }
        if (instance.type === 'svg') {
            const svgChildren = instance.svgChildren;
            const updated = nodeFromProps(type, updatePayload);
            Object.assign(instance, updated);
            instance.svgChildren = svgChildren;
            instance.children = [];
            instance._cachedSrc = undefined; // invalidate cached markup
            return;
        }
        const updated = nodeFromProps(type, updatePayload);
        const children = instance.children;
        Object.assign(instance, updated);
        instance.children = children;
    },
    commitTextUpdate: (instance, _old, newText) => {
        instance.text = newText;
    },
    commitMount: () => { },
    resetTextContent: () => { },
    clearContainer: (container) => { container.children = []; },
    detachDeletedInstance: () => { },
    hideInstance: () => { },
    hideTextInstance: () => { },
    unhideInstance: () => { },
    unhideTextInstance: () => { },
    getCurrentEventPriority: () => constants_1.DefaultEventPriority,
    getInstanceFromNode: () => null,
    beforeActiveInstanceBlur: () => { },
    afterActiveInstanceBlur: () => { },
    prepareScopeUpdate: () => { },
    getInstanceFromScope: () => null,
    preparePortalMount: () => { },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
});
