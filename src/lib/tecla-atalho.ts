/** Símbolo do modificador principal no teclado da pessoa. */
const ehMac =
  typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform ?? "");

export const tecla = ehMac ? "\u2318" : "Ctrl";

/** Símbolo de Shift, com o nome da tecla fora do Mac. */
export const teclaShift = ehMac ? "\u21e7" : "Shift";
