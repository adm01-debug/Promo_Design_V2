import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { format } from "date-fns";
import type { Asset } from "../hooks/use-assets";
import type { Client } from "@/features/clients/hooks/use-clients";
import { formatBytes, formatNumberBr } from "@/lib/format";

/** Tamanho no filtro, ja na unidade escolhida pelo usuario. */
function formatSizeInUnit(bytes: number, unit: "KB" | "MB"): string {
  const valor = unit === "KB" ? bytes / 1024 : bytes / 1024 / 1024;
  return `${formatNumberBr(valor, valor < 10 ? 1 : 0)} ${unit}`;
}

const TYPE_LABEL: Record<string, string> = {
  logo: "Logo",
  art: "Arte",
  photo: "Foto",
  mockup: "Mockup",
  document: "Documento",
  other: "Outro",
};

