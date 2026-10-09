/** Which console the owner last used on this device. Simple is the default for everyone. */
export type AdminMode = "simple" | "pro";

const KEY = "mtech-admin-mode";

export function getAdminMode(): AdminMode {
  try {
    return window.localStorage.getItem(KEY) === "pro" ? "pro" : "simple";
  } catch {
    return "simple";
  }
}

export function setAdminMode(mode: AdminMode) {
  try {
    window.localStorage.setItem(KEY, mode);
  } catch {
    /* private mode: the choice still applies to this visit */
  }
}

/** Where signing in should land: the calm console unless the owner chose the full one. */
export function adminHomePath(): "/admin/simple" | "/admin/dashboard" {
  return getAdminMode() === "pro" ? "/admin/dashboard" : "/admin/simple";
}
