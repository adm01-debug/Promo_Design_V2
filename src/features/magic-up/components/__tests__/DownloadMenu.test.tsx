import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DownloadMenu from "../DownloadMenu";

const h = vi.hoisted(() => ({ registrar: vi.fn() }));
vi.mock("@/hooks/use-registrar-saida", () => ({ useRegistrarSaida: () => h.registrar }));

const escolher = async (item: string) => {
  const user = userEvent.setup();
  render(<DownloadMenu imageUrl="https://exemplo.invalid/a.png" fileName="magicup-1" />);
  await user.click(screen.getByRole("button", { name: "Baixar ou compartilhar mockup" }));
  await user.click(await screen.findByText(item));
};

describe("DownloadMenu: nada sai sem registro", () => {
  const abrir = vi.fn();
  const buscar = vi.fn(() => Promise.reject(new Error("sem rede")));
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("open", abrir);
    vi.stubGlobal("fetch", buscar);
  });

  it("registra e só então envia pelo WhatsApp", async () => {
    h.registrar.mockResolvedValueOnce(true);
    await escolher("Enviar WhatsApp");
    await waitFor(() => expect(abrir).toHaveBeenCalledOnce());
    expect(h.registrar).toHaveBeenCalledWith({
      tipo: "mockup",
      detalhe: "magicup-1 por WhatsApp",
    });
  });

  it.each(["Enviar WhatsApp", "Baixar PNG", "Baixar JPG"])(
    "sem registro, %s não sai",
    async (item) => {
      h.registrar.mockResolvedValueOnce(false);
      await escolher(item);
      await waitFor(() => expect(h.registrar).toHaveBeenCalledOnce());
      expect(abrir).not.toHaveBeenCalled();
      expect(buscar).not.toHaveBeenCalled();
    },
  );
});
