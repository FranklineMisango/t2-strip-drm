import { KeyInjector } from 'react-drm';

let keys: KeyInjector;
try {
  keys = new KeyInjector();
} catch {
  // /dev/uinput requires root or the 'uinput' group. In preview mode (or
  // without hardware) key injection isn't available — provide a no-op so
  // importing this module never crashes the app.
  keys = { injectKey: () => {} } as unknown as KeyInjector;
}

export { keys };
