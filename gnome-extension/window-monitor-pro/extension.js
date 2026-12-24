/* SPDX-License-Identifier: GPL-2.0-or-later
 *
 * Original: 2022 Hendrik G. Seliger
 * Forked and enhanced: 2024 Muhammed Hussien
 *
 * Based on Window Calls by ickyicky, with D-Bus signal support based on an
 * example by dceee. Source:
 * https://github.com/dev-muhammad-adel/window-calls-extended
 */

import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Shell from 'gi://Shell';

const DBUS_IFACE = `
<node>
  <interface name="org.gnome.Shell.Extensions.WindowMonitorPro">
    <method name="List">
      <arg type="s" direction="out" name="win"/>
    </method>
    <method name="RunningApps">
      <arg type="s" direction="out" name="apps"/>
    </method>
    <signal name="RunningAppsChanged">
      <arg type="s" name="apps"/>
    </signal>
    <method name="FocusTitle">
      <arg type="s" direction="out"/>
    </method>
    <method name="FocusPID">
      <arg type="s" direction="out"/>
    </method>
    <method name="FocusID">
      <arg type="s" direction="out"/>
    </method>
    <method name="FocusClass">
      <arg type="s" direction="out"/>
    </method>
    <method name="FocusWindow">
      <arg type="s" direction="in" name="wmClass"/>
      <arg type="b" direction="out" name="success"/>
    </method>
    <signal name="WindowFocusChanged">
      <arg type="s" name="window_id"/>
      <arg type="s" name="window_title"/>
      <arg type="s" name="window_class"/>
      <arg type="s" name="window_pid"/>
    </signal>
  </interface>
</node>`;

function focusedWindow() {
  return global.display.get_focus_window();
}

export default class WindowMonitorPro {
  enable() {
    this._dbus = Gio.DBusExportedObject.wrapJSObject(DBUS_IFACE, this);
    this._dbus.export(
      Gio.DBus.session,
      '/org/gnome/Shell/Extensions/WindowMonitorPro',
    );
    this._focusChangedId = global.display.connect(
      'notify::focus-window',
      () => this._emitFocusChanged(),
    );
    this._appSystem = Shell.AppSystem.get_default();
    this._appStateChangedId = this._appSystem.connect(
      'app-state-changed',
      () => this._emitRunningAppsChanged(),
    );
  }

  disable() {
    if (this._focusChangedId) {
      global.display.disconnect(this._focusChangedId);
      this._focusChangedId = null;
    }
    if (this._appSystem && this._appStateChangedId) {
      this._appSystem.disconnect(this._appStateChangedId);
      this._appStateChangedId = null;
    }
    this._dbus?.flush();
    this._dbus?.unexport();
    this._dbus = null;
  }

  _emitFocusChanged() {
    const win = focusedWindow();
    const values = win
      ? [
          win.get_id().toString(),
          win.get_title() || '',
          win.get_wm_class() || '',
          win.get_pid().toString(),
        ]
      : ['0', 'Desktop', 'Desktop', '0'];

    this._dbus.emit_signal(
      'WindowFocusChanged',
      new GLib.Variant('(ssss)', values),
    );
  }

  List() {
    const windows = global.get_window_actors().map(actor => {
      const win = actor.meta_window;
      return {
        class: win.get_wm_class(),
        pid: win.get_pid(),
        id: win.get_id(),
        maximized:
          (win.maximized_horizontally ? 1 : 0) |
          (win.maximized_vertically ? 2 : 0),
        focus: win.has_focus(),
        title: win.get_title(),
      };
    });
    return JSON.stringify(windows);
  }

  _appIconString(app) {
    try {
      const gicon = app.get_app_info?.()?.get_icon?.();
      if (gicon) {
        if (typeof gicon.get_file === 'function') {
          const path = gicon.get_file()?.get_path?.();
          if (path) return path;
        }
        if (typeof gicon.get_names === 'function') {
          const names = gicon.get_names();
          if (names && names.length > 0) return names[0];
        }
        const str = gicon.to_string?.();
        if (str) return str;
      }
    } catch {}
    return '';
  }

  RunningApps() {
    // Same application source Ubuntu Dock uses: running Shell.App entries,
    // including unpinned apps that are currently open.
    const apps = Shell.AppSystem.get_default().get_running().map(app => ({
      id: app.get_id(),
      name: app.get_name() || '',
      icon: this._appIconString(app),
    }));
    return JSON.stringify(apps);
  }

  _emitRunningAppsChanged() {
    this._dbus.emit_signal(
      'RunningAppsChanged',
      new GLib.Variant('(s)', [this.RunningApps()]),
    );
  }

  FocusTitle() {
    return focusedWindow()?.get_title() || '';
  }

  FocusPID() {
    return focusedWindow()?.get_pid().toString() || '';
  }

  FocusID() {
    return focusedWindow()?.get_id().toString() || '';
  }

  FocusClass() {
    return focusedWindow()?.get_wm_class() || '';
  }

  _activateWindow(win) {
    const time = global.get_current_time();
    if (win.minimized) win.unminimize();
    const ws = win.get_workspace();
    if (ws) ws.activate_with_focus(win, time);
    else win.activate(time);
  }

  FocusWindow(wmClass) {
    const query = (wmClass || '').trim();
    if (!query) return false;

    const desktopId = query.endsWith('.desktop') ? query : `${query}.desktop`;
    const desktopIdLower = desktopId.toLowerCase();
    const queryLower = query.replace(/\.desktop$/i, '').toLowerCase();

    // 1. Exact GNOME Shell app lookup (same mechanism as Ubuntu Dock).
    const appSystem = Shell.AppSystem.get_default();
    let app = appSystem.lookup_app(desktopId);
    if (!app || app.get_n_windows() === 0) {
      app = appSystem.get_running().find(a => {
        const id = (a.get_id() || '').toLowerCase();
        return id === desktopIdLower || id.replace(/\.desktop$/i, '') === queryLower;
      });
    }
    if (app && app.get_n_windows() > 0) {
      const appWindows = app.get_windows();
      const target = appWindows.find(w => !w.skip_taskbar) || appWindows[0];
      if (target) {
        this._activateWindow(target);
        return true;
      }
    }

    // 2. Fallback: case-insensitive match against wm_class, wm_class_instance,
    //    or tracked app id across open windows.
    const tracker = Shell.WindowTracker.get_default();
    const windows = global.get_window_actors()
      .map(actor => actor.meta_window)
      .filter(w => w && !w.skip_taskbar);

    let best = null;
    let bestScore = -1;
    let bestTime = -1;

    for (const w of windows) {
      const cls = (w.get_wm_class() || '').toLowerCase();
      const inst = (w.get_wm_class_instance() || '').toLowerCase();
      const appId = (tracker.get_window_app(w)?.get_id() || '').toLowerCase();
      const appBase = appId.replace(/\.desktop$/i, '');

      let score = -1;
      if (appId === desktopIdLower || appBase === queryLower || cls === queryLower || inst === queryLower) {
        score = 2;
      } else if (
        (cls && cls.includes(queryLower)) ||
        (inst && inst.includes(queryLower)) ||
        (appBase && appBase.includes(queryLower))
      ) {
        score = 1;
      }

      if (score > 0) {
        const t = typeof w.get_user_time === 'function' ? w.get_user_time() : 0;
        if (score > bestScore || (score === bestScore && t > bestTime)) {
          best = w;
          bestScore = score;
          bestTime = t;
        }
      }
    }

    if (best) {
      this._activateWindow(best);
      return true;
    }
    return false;
  }
}
