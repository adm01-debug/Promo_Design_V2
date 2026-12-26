import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";
import eslintConfigPrettier from "eslint-config-prettier";

// ============================================================================
// Padrao visual (E147): impede que cor crua, texto solto e altura avulsa
// voltem ao codigo. So vale para classe de estilo; cor em dado (canvas, PDF,
// paletas de video, cores de marca) nao e alcancada.
// ----------------------------------------------------------------------------
const SELETOR_TEXTO = {
  selector: "Literal[value=/text-\\[[0-9.]+(px|rem)\\]/]",
  message:
    "Tamanho de texto solto nao e permitido. Use os papeis de tipografia (text-caption, text-body, text-title...).",
};
const SELETOR_PALETA = {
  selector:
    "Literal[value=/(bg|text|border|from|via|to|ring|fill|stroke|shadow|divide|outline|accent|caret|placeholder|decoration)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]{2,3}/]",
  message:
    "Cor crua da paleta Tailwind nao e permitida. Use os tokens do tema (success, warning, destructive, info...).",
};
const SELETOR_TEXTO_MODELO = {
  selector: "TemplateElement[value.raw=/text-\\[[0-9.]+(px|rem)\\]/]",
  message: SELETOR_TEXTO.message,
};
const SELETOR_PALETA_MODELO = {
  selector:
    "TemplateElement[value.raw=/(bg|text|border|from|via|to|ring|fill|stroke|shadow|divide|outline|accent|caret|placeholder|decoration)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]{2,3}/]",
  message: SELETOR_PALETA.message,
};
const SELETOR_HEX = {
  selector: "Literal[value=/\\[#[0-9a-fA-F]{3,8}/]",
  message: "Cor hexadecimal em classe nao e permitida. Use os tokens do tema.",
};
const SELETOR_HEX_MODELO = {
  selector: "TemplateElement[value.raw=/\\[#[0-9a-fA-F]{3,8}/]",
  message: SELETOR_HEX.message,
};
const SELETOR_ALTURA = {
  selector:
    "JSXOpeningElement[name.name='Button'] JSXAttribute[name.name='className'] Literal[value=/(^|\\s)h-[67](\\s|$)/]",
  message: 'Altura avulsa em Button nao e permitida. Use size="xs" ou size="icon-sm".',
};
const SELETOR_ALTURA_MODELO = {
  selector:
    "JSXOpeningElement[name.name='Button'] JSXAttribute[name.name='className'] TemplateElement[value.raw=/(^|\\s)h-[67](\\s|$)/]",
  message: SELETOR_ALTURA.message,
};
const SELETOR_CONFIRMA = {
  selector:
    "CallExpression[callee.name=/^(confirm|alert|prompt)$/], CallExpression[callee.object.name='window'][callee.property.name=/^(confirm|alert|prompt)$/]",
  message: "Confirmacao do navegador nao e permitida. Use o ConfirmDialog do sistema.",
};
const SELETOR_BOTAO = {
  selector: "JSXOpeningElement[name.name='button']",
  message: "Botao montado a mao nao e permitido. Use o componente Button.",
};

const PADRAO_VISUAL = [
  SELETOR_TEXTO,
  SELETOR_TEXTO_MODELO,
  SELETOR_PALETA,
  SELETOR_PALETA_MODELO,
  SELETOR_HEX,
  SELETOR_HEX_MODELO,
  SELETOR_ALTURA,
  SELETOR_ALTURA_MODELO,
  SELETOR_CONFIRMA,
];
const BOTAO_CRU = [SELETOR_BOTAO];

// Arquivos que ficaram com <button> a mao de proposito (E061): cartao, amostra
// de cor e linha clicavel — semantica de lista/cor, nao de acao.
const EXCECOES_BOTAO = [
  "src/components/AppSidebar.tsx", // item de lista clicavel
  "src/components/FilterChip.tsx", // chip de filtro com contador
  "src/components/NotificationPanel.tsx", // linha de notificacao clicavel
  "src/components/StatCard.tsx", // cartao inteiro clicavel
  "src/components/ui/pagination.tsx", // numeracao de pagina (lista)
  "src/pages/ResetPassword.tsx", // mostrador de forca da senha
  "src/features/mockup/components/EditorRightPanel.tsx", // amostra de cor
  "src/features/mockup/components/MockupProductStep.tsx", // cartao de produto
  "src/features/mockup/components/MockupAreaStep.tsx", // cartao de area
  "src/features/mockup/components/MockupRightPanel.tsx", // amostra de cor
  "src/features/mockup/components/MockupCanvas.tsx", // area de desenho
  "src/features/mockup/pages/MockupCompare.tsx", // cartao de comparacao
  "src/features/mockup/pages/MockupEditor.tsx", // camada clicavel do canvas
  "src/features/magic-up/components/MagicUpProductPickerModal.tsx", // cartao
  "src/features/magic-up/pages/MagicUpGenerate.tsx", // cartao de resultado
  "src/features/dam/components/BrandApplicationPreview.tsx", // cartao
  "src/features/dam/components/RelatedFavorites.tsx", // miniatura clicavel
  "src/features/dam/components/PreviewThumbStrip.tsx", // miniatura
  "src/features/dam/components/AssetVersionHistory.tsx", // linha de versao
  "src/features/dam/components/TagChipsInput.tsx", // chip de tag
  "src/features/dam/components/version-history/VersionTimeline.tsx", // linha
  "src/features/dam/components/AssetListView.tsx", // linha da tabela
  "src/features/dam/components/BrandPreviewCard.tsx", // cartao de marca
  "src/features/dam/components/AssetPicker.tsx", // cartao de ativo
  "src/features/dam/components/PdfPageSelectorDialog.tsx", // pagina do PDF
  "src/features/dam/pages/BrandHistoryPage.tsx", // linha do historico
  "src/features/video/components/FrameAnchorsPicker.tsx", // quadro do video
  "src/features/video/components/MotionPresetPicker.tsx", // cartao de preset
  "src/features/video/pages/VideoCinema.tsx", // cartao de ajuste
  "src/features/video/pages/VideoMoodboard.tsx", // cartao de cena
  "src/features/video/pages/VideoHistory.tsx", // cartao de video
  "src/features/video/pages/VideoPhotodump.tsx", // cartao de foto
  "src/features/video/pages/VideoNew.tsx", // cartao de template
];

// Letra desenhada dentro da imagem do video: fonte, tamanho e cor sao parte do
// desenho, nao do padrao de tela.
const EXCECOES_TEXTO = ["src/features/video/components/animations/**"];

const SEM_TEXTO_SOLTO = PADRAO_VISUAL.filter(
  (item) => item !== SELETOR_TEXTO && item !== SELETOR_TEXTO_MODELO,
);

export default tseslint.config(
  // A copia vendorizada do promo-tarefas e travada por hash (.promo-tarefas.lock):
  // nao pode ser editada aqui, entao nao faz sentido o lint desta base reprova-la.
  // O kit roda o proprio lint em adm01-debug/Promo_Tarefas_Integra-o_Sistemas.
  { ignores: ["dist", "supabase/functions/_shared/promo-tarefas/**"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended, eslintConfigPrettier],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      // react-refresh só afeta velocidade de HMR em dev, não runtime.
      // shadcn/ui e contextos co-exportam variants/hooks por design — a regra
      // gera falso-positivo. Mantida como "off" no lint estrito.
      "react-refresh/only-export-components": "off",
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
      "@typescript-eslint/no-explicit-any": "error",
      // Non-null assertion is idiomatic and safe in specific contexts:
      // - Deno.env.get() in Edge Functions (fail-fast on missing secrets)
      // - Canvas/ref access after mount guards
      // - shadcn/ui internal components (upstream code)
      // TypeScript strictNullChecks já protege contra o resto. Manter como "off"
      // evita ruído estilístico sem perda de segurança runtime.
      // ADR-0008: a regra sai de "off" para "warn" no codigo do app.
      // Edge Functions continuam "off" no override abaixo, porque Deno.env.get()!
      // e fail-fast idiomatico e o gate roda `eslint . --max-warnings 0`.
      "@typescript-eslint/no-non-null-assertion": "warn",
      "react-hooks/exhaustive-deps": "error",
      // set-state-in-effect: sincronizar estado derivado de prop dentro de
      // useEffect e idioma React valido e nao gera loop nos 48 arquivos
      // afetados (maximo 2 ocorrencias por arquivo). E divida de performance,
      // nao bug. Refatorar tudo antes de adotar o plugin 7.x bloquearia o
      // upgrade sem ganho de negocio. Ver PR #90 e #110.
      "react-hooks/set-state-in-effect": "off",
      // immutability: as 3 ocorrencias (ServiceOrder.tsx) sao falso positivo —
      // os acessos estao dentro de useEffect, que roda apos o render, quando
      // os hooks ja foram inicializados.
      "react-hooks/immutability": "off",
    },
  },
  {
    files: [
      "supabase/functions/**/*.ts",
      "e2e/**/*.ts",
      "src/**/__tests__/**/*.{ts,tsx}",
      "src/**/*.test.{ts,tsx}",
      "src/test/**/*.{ts,tsx}",
    ],
    rules: {
      // Deno.env.get(...)! e fail-fast idiomatico (ADR-0008). Em testes, o `!`
      // e a forma normal de estreitar fixtures e elementos do DOM; o gate roda
      // `eslint . --max-warnings 0` e nao ha ganho de seguranca em reescrever.
      "@typescript-eslint/no-non-null-assertion": "off",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/**/*.test.*", "src/**/__tests__/**", "src/test/**"],
    rules: {
      "no-restricted-syntax": ["error", ...PADRAO_VISUAL, ...BOTAO_CRU],
    },
  },
  {
    files: ["src/components/ui/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": ["error", ...PADRAO_VISUAL],
    },
  },
  {
    files: EXCECOES_BOTAO,
    rules: {
      "no-restricted-syntax": ["error", ...PADRAO_VISUAL],
    },
  },
  {
    files: EXCECOES_TEXTO,
    rules: {
      "no-restricted-syntax": ["error", ...SEM_TEXTO_SOLTO],
    },
  },
);
