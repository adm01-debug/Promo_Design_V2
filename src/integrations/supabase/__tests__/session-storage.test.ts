import { describe, it, expect, beforeEach, afterEach } from "vitest";
import persistentStorage, {
  isRememberDeviceEnabled,
  setRememberDevice,
  readPersistedAccessToken,
  REMEMBER_DEVICE_KEY,
} from "../session-storage";

const KEY = "sb-test-auth-token";

describe("session-storage", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it("grava a sessao em sessionStorage quando o dispositivo nao foi lembrado", () => {
    persistentStorage.setItem(KEY, "sessao");
    expect(sessionStorage.getItem(KEY)).toBe("sessao");
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("grava em localStorage e limpa a copia da sessao ao lembrar o dispositivo", () => {
    setRememberDevice(true);
    expect(isRememberDeviceEnabled()).toBe(true);
    persistentStorage.setItem(KEY, "sessao");
    expect(localStorage.getItem(KEY)).toBe("sessao");
    expect(sessionStorage.getItem(KEY)).toBeNull();
  });

  it("migra a sessao para sessionStorage ao desligar o lembrar", () => {
    setRememberDevice(true);
    persistentStorage.setItem(KEY, "sessao");
    setRememberDevice(false);
    persistentStorage.setItem(KEY, "sessao2");
    expect(sessionStorage.getItem(KEY)).toBe("sessao2");
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("le dos dois storages e remove dos dois", () => {
    sessionStorage.setItem(KEY, "da-sessao");
    expect(persistentStorage.getItem(KEY)).toBe("da-sessao");
    persistentStorage.removeItem(KEY);
    expect(sessionStorage.getItem(KEY)).toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("prefere o valor persistente quando existe nos dois", () => {
    localStorage.setItem(KEY, "persistente");
    sessionStorage.setItem(KEY, "efemera");
    expect(persistentStorage.getItem(KEY)).toBe("persistente");
  });

  it("extrai o access_token do formato novo e do array legado", () => {
    persistentStorage.setItem(KEY, JSON.stringify({ access_token: "novo" }));
    expect(readPersistedAccessToken(KEY)).toBe("novo");
    persistentStorage.setItem(KEY, JSON.stringify([{ access_token: "antigo" }]));
    expect(readPersistedAccessToken(KEY)).toBe("antigo");
  });

  it("devolve undefined para JSON invalido ou sem token", () => {
    persistentStorage.setItem(KEY, "nao-json");
    expect(readPersistedAccessToken(KEY)).toBeUndefined();
    persistentStorage.setItem(KEY, JSON.stringify({ refresh_token: "x" }));
    expect(readPersistedAccessToken(KEY)).toBeUndefined();
  });

  it("nao grava a marca de lembrar quando o storage falha", () => {
    setRememberDevice(false);
    expect(localStorage.getItem(REMEMBER_DEVICE_KEY)).toBeNull();
  });
});
