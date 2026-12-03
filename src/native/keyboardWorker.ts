import { workerData, parentPort } from 'worker_threads';
import { KeyboardReader } from './keyboard';

try {
  const keyboard = new KeyboardReader(workerData.devicePath);

  keyboard.onKey((code, value) => {
    parentPort?.postMessage({ code, value });
  });
} catch (err) {
  try {
    parentPort?.postMessage({ error: err instanceof Error ? err.message : String(err) });
  } catch {}
  process.exitCode = 1;
}