import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AssetUploadList } from "../AssetUploadList";
import type { FileEntry } from "../../hooks/use-asset-upload-entries";

vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: vi.fn(), storage: {} } }));

function makeEntry(overrides: Partial<FileEntry> = {}): FileEntry {
  return {
    id: "e1",
    file: new File(["x".repeat(2048)], "arte.png", { type: "image/png" }),
    preview: null,
    kind: "image",
    previewLoading: false,
    progress: 0,
    status: "pending",
    ...overrides,
  };
}

function renderList(entries: FileEntry[]) {
  return render(
    <AssetUploadList
      entries={entries}
      isUploading={false}
      onRemove={vi.fn()}
      onChangePdfPage={vi.fn()}
      onOpenPdfSelector={vi.fn()}
      onResetAllPdfs={vi.fn()}
    />,
  );
}

describe("AssetUploadList — progresso e fase", () => {
  it("mostra o rótulo da fase e a barra enquanto envia", () => {
    renderList([makeEntry({ status: "uploading", phase: "uploading-thumb", progress: 70 })]);

    expect(screen.getByText("Enviando thumbnail…")).toBeInTheDocument();
    const bar = screen.getByRole("progressbar");
    expect(bar).toHaveAttribute("aria-valuenow", "70");
    expect(bar).toHaveAttribute("aria-label", "Enviando thumbnail… — 70%");
  });

  it("não mostra barra nem fase para arquivo pendente", () => {
    renderList([makeEntry()]);

    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
    expect(screen.queryByText("Analisando arquivo…")).not.toBeInTheDocument();
  });

  it("usa rótulo genérico quando a fase ainda não foi informada", () => {
    renderList([makeEntry({ status: "uploading", progress: 42 })]);

    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-label", "Enviando 42%");
  });

  it("tolera progresso fora da faixa 0-100", () => {
    renderList([makeEntry({ status: "uploading", phase: "saving-record", progress: 140 })]);

    const bar = screen.getByRole("progressbar");
    expect(bar.firstElementChild).toHaveStyle({ width: "100%" });
  });
});
