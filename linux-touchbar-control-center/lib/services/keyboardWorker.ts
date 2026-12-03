import { Worker } from 'worker_threads';
import { join } from 'path';

const workerPath = join(__dirname, '..', '..', '..', 'node_modules', 'react-drm', 'dist', 'src', 'native', 'keyboardWorker.js');

/**
 * KeyboardReader that runs in a Worker thread so that blocking evdev reads
 * on /dev/input/eventX cannot freeze the UI thread.
 */
export class KeyboardReaderWorker {
  private worker: Worker;
  private listeners = new Set<(code: number, value: number) => void>();
  private stopped = false;

  constructor(devicePath?: string) {
    this.worker = new Worker(workerPath, { workerData: { devicePath } });

    this.worker.on('message', (msg: { code?: number; value?: number; error?: string }) => {
      if (msg.error) {
        console.error('[keyboardWorker] worker error:', msg.error);
        return;
      }
      if (this.stopped) return;
      if (msg.code !== undefined && msg.value !== undefined) {
        this.listeners.forEach((listener) => listener(msg.code!, msg.value!));
      }
    });

    this.worker.on('error', (err: unknown) => {
      console.error('[keyboardWorker] worker error:', err instanceof Error ? err.message : err);
    });

    this.worker.on('exit', (code) => {
      if (code !== 0 && !this.stopped) {
        console.error(`[keyboardWorker] worker exited with code ${code}`);
      }
    });
  }

  /** Subscribe to raw key events. Returns an unsubscribe function. */
  onKey(listener: (code: number, value: number) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  stop(): void {
    this.stopped = true;
    this.worker.terminate();
    this.listeners.clear();
  }

  isAlive(): boolean {
    return !this.stopped;
  }
}