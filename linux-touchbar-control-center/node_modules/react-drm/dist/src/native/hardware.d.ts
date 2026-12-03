/**
 * Hardware identifiers for the Touch Bar and its host machine — DRM driver
 * names, backlight sysfs nodes, USB id and the keyboard bridge name. Single
 * source of truth for every TypeScript consumer (the renderer and the control
 * center). install.sh, the udev rule and the C++ binding keep their own
 * literal copies; they're bash/udev/C++ and can't import this.
 *
 * These values are read from env at startup, defaulting to the upstream
 * (t2linux) names when a variable is unset. Each distro sources its own env
 * file — .env.example.t2linux or .env.example.kait2en — so a build runs with a
 * single, coherent set of names (never a union across distros).
 *
 * List-valued variables are comma-separated strings.
 */
export declare const TB_BACKLIGHT_NAMES: string[];
export declare const DISPLAY_BACKLIGHT_NAMES: string[];
export declare const DISP_BACKLIGHT_NAMES: string[];
export declare const TOUCHBAR_DRM_DRIVERS: string[];
export declare const TOUCHBAR_USB_VENDOR_ID: string;
export declare const TOUCHBAR_USB_PRODUCT_ID: string;
export declare const TOUCHBAR_USB_BRIDGE: string[];
