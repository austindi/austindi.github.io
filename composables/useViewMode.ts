// The site has two views of the same content: the standard pages and the lab, a 3D room.
// The visitor's choice is saved in the browser, so the home page can open in the view they last used.
const KEY = "view";

export type ViewMode = "standard" | "lab";

export function savedViewMode(): ViewMode {
  try {
    return localStorage.getItem(KEY) === "lab" ? "lab" : "standard";
  } catch {
    // Storage can be unavailable in private windows. The standard view is then always the default.
    return "standard";
  }
}

export function saveViewMode(mode: ViewMode) {
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    // Nothing to do: the choice then lasts for this visit only.
  }
}
