import type { PreviewDisplay } from '../native/preview-display';
import type { RenderResult } from '../renderer/renderer';
export interface PreviewServerOptions {
    port?: number;
    host?: string;
}
export interface PreviewServerHandle {
    url: string;
    stop(): void;
}
/**
 * Serves the browser dev-preview page and streams PreviewDisplay's Cairo
 * framebuffer to it over WebSocket, forwarding the browser's simulated
 * touch input back into the same touchStart/Move/End API real Touch Bar
 * hardware drives (RenderResult from render()/renderHot()).
 */
export declare function startPreviewServer(display: PreviewDisplay, input: Pick<RenderResult, 'touchStart' | 'touchMove' | 'touchEnd'>, options?: PreviewServerOptions): PreviewServerHandle;
