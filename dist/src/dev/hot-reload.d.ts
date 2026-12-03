import type { RenderResult, RenderOptions } from '../renderer/renderer';
import type { Display } from '../native/binding';
export declare function renderHot(appModulePath: string, display: Display, options?: RenderOptions & {
    appProps?: Record<string, unknown>;
    watch?: boolean;
}): RenderResult;
