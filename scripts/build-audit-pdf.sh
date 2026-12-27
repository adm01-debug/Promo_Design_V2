#!/usr/bin/env bash
# Gera o PDF do relatorio de auditoria a partir do markdown.
#
# O markdown usa emoji (check, circulo vermelho) e PT-BR acentuado. O pdflatex
# nao compos esses caracteres nem com inputenc/T1, e o xelatex/lualatex exigem
# fontes do sistema. Em vez de reescrever o markdown (que e o documento oficial,
# lido no GitHub), os simbolos sao trocados por texto aqui e o preamble carrega
# inputenc/fontenc para o acento em portugues.
set -euo pipefail

SRC="${1:-docs/enterprise-audit-report.md}"
OUT="${2:-docs/audit_report.pdf}"

if [ ! -f "$SRC" ]; then
  echo "arquivo nao encontrado: $SRC" >&2
  exit 1
fi

# Sem pandoc o loop de motores falha em todos e a mensagem final culparia o
# LaTeX, que pode estar instalado. Faltando a ferramenta, diz qual falta.
for ferramenta in pandoc python3; do
  if ! command -v "$ferramenta" >/dev/null 2>&1; then
    echo "ferramenta necessaria nao encontrada: $ferramenta" >&2
    exit 1
  fi
done

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

python3 - "$SRC" "$TMP/audit.md" <<'PY'
import io
import sys

src, dst = sys.argv[1], sys.argv[2]
texto = io.open(src, encoding="utf-8").read()

simbolos = (
    ("\u2705", "[OK]"),
    ("\u274c", "[X]"),
    ("\U0001f534", "[CRITICO]"),
    ("\U0001f7e1", "[ATENCAO]"),
    ("\U0001f7e2", "[OK]"),
    ("\u26a0\ufe0f", "[AVISO]"),
    ("\u23f8", "[PAUSA]"),
    ("\u2b50", "*"),
)

for emoji, texto_puro in simbolos:
    texto = texto.replace(emoji, texto_puro)

# Qualquer emoji restante quebraria o LaTeX: remove o que nao for BMP/ASCII.
texto = "".join(ch if ord(ch) < 0x2500 else "" for ch in texto)

io.open(dst, "w", encoding="utf-8").write(texto)
PY

printf '%s\n' \
  '\usepackage[utf8]{inputenc}' \
  '\usepackage[T1]{fontenc}' \
  '\usepackage{textcomp}' \
  '\usepackage{longtable,booktabs}' \
  > "$TMP/header.tex"

mkdir -p "$(dirname "$OUT")"

for engine in pdflatex xelatex lualatex; do
  if command -v "$engine" >/dev/null 2>&1; then
    echo "gerando $OUT com $engine"
    if pandoc "$TMP/audit.md" -o "$OUT" \
        --pdf-engine="$engine" \
        -V geometry:margin=2cm \
        -V colorlinks=true \
        -H "$TMP/header.tex"; then
      echo "PDF gerado: $OUT"
      exit 0
    fi
    echo "falhou com $engine, tentando o proximo" >&2
  fi
done

echo "nenhum motor LaTeX conseguiu gerar o PDF" >&2
exit 1