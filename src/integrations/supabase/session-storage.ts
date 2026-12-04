/**
 * Storage da sessao do Supabase.
 *
 * O token (incluindo `refresh_token`) ficava sempre em `localStorage`, onde
 * qualquer XSS o le. Aqui a sessao vive em `sessionStorage` por padrao — some
 * ao fechar a aba — e so vai para `localStorage` quando o usuario escolhe
 * "lembrar neste dispositivo" na tela de login.
 *
 * A chave e a mesma nos dois storages para reaproveitar o que ja esta gravado:
 * `getItem` le primeiro o persistente, entao `sessionStorage`, e `setItem`
 * sempre limpa a copia do outro storage para nao duplicar token.
 */

export const REMEMBER_DEVICE_KEY = "promo-design-remember-device";

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function safeStorage(kind: "local" | "session"): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    const store = kind === "local" ? window.localStorage : window.sessionStorage;
    // Safari em modo privado expoe o objeto mas lanca ao escrever.
    const probe = "__promo_storage_probe__";
    store.setItem(probe, "1");
    store.removeItem(probe);
    return store;
  } catch {
    return null;
  }
}

/** `true` quando o usuario pediu para manter a sessao entre reinicios do navegador. */
export function isRememberDeviceEnabled(): boolean {
  const local = safeStorage("local");
  return local?.getItem(REMEMBER_DEVICE_KEY) === "true";
}

export function setRememberDevice(enabled: boolean): void {
  const local = safeStorage("local");
  if (!local) return;
  if (enabled) local.setItem(REMEMBER_DEVICE_KEY, "true");
  else local.removeItem(REMEMBER_DEVICE_KEY);
}

const persistentStorage: StorageLike = {
  getItem(key) {
    const local = safeStorage("local");
    const remembered = local?.getItem(key);
    if (remembered !== null && remembered !== undefined) return remembered;
    return safeStorage("session")?.getItem(key) ?? null;
  },
  setItem(key, value) {
    const target = isRememberDeviceEnabled() ? safeStorage("local") : safeStorage("session");
    const other = isRememberDeviceEnabled() ? safeStorage("session") : safeStorage("local");
    other?.removeItem(key);
    target?.setItem(key, value);
  },
  removeItem(key) {
    safeStorage("local")?.removeItem(key);
    safeStorage("session")?.removeItem(key);
  },
};

export default persistentStorage;

/**
 * Le o `access_token` da sessao persistida, aceitando tanto o formato novo
 * (`{access_token}`) quanto o array de versoes antigas do supabase-js.
 * Usado apenas no proxy de dev (`vite.config.ts`), onde o SDK nao expoe a sessao.
 */
export function readPersistedAccessToken(storageKey: string): string | undefined {
  const raw = persistentStorage.getItem(storageKey);
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const current = parsed[parsed.length - 1] as { access_token?: unknown } | undefined;
      return typeof current?.access_token === "string" ? current.access_token : undefined;
    }
    const obj = parsed as { access_token?: unknown } | null;
    return typeof obj?.access_token === "string" ? obj.access_token : undefined;
  } catch {
    return undefined;
  }
}
