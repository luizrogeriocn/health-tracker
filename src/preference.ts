const key = "health-tracker:spreadsheet-id";

export function rememberedId(): string | undefined {
  try {
    const id = window.localStorage.getItem(key);
    return id && /^[\w-]{15,}$/.test(id) ? id : undefined;
  } catch {
    return undefined;
  }
}

export function savePreference(id?: string): boolean {
  try {
    if (id) window.localStorage.setItem(key, id);
    else window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
