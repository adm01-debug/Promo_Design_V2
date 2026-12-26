import { useState, useMemo, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Wand2, Sparkles, Send, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SAMPLE_PROMPTS, PROMPT_CATEGORIES } from "@/features/magic-up";
import { useProducts, useCategories, useProductVariants } from "@/features/mockup";
import type { DbProduct } from "@/features/mockup";
import { useMagicUpJobs, useMagicUpStyles, DEFAULT_STYLE_OPTIONS } from "@/features/magic-up";
import MagicUpLeftPanel from "@/features/magic-up/components/MagicUpLeftPanel";
import MagicUpProductPickerModal from "@/features/magic-up/components/MagicUpProductPickerModal";
import MagicUpResultsGrid from "@/features/magic-up/components/MagicUpResultsGrid";
import ErrorState from "@/components/ErrorState";
import { Textarea } from "@/components/ui/textarea";
import { FilterChip } from "@/components/FilterChip";
import { buildSmartPrompt } from "@/features/magic-up/lib/prompt-builder";
import { PageTitle } from "../../../components/PageHeader";

const MagicUpGenerate = () => {
  const [prompt, setPrompt] = useState("");
  // Último texto que a tela escreveu sozinha: só ele pode ser substituído ao trocar produto/estilo.
  const promptAutomatico = useRef("");
  const [selectedCategory, setSelectedCategory] = useState<string>("Todos");
  const {
    enqueueBatch,
    jobs,
    isLoading: jobsLoading,
    isError: jobsError,
    refetch: refetchJobs,
  } = useMagicUpJobs();
  const { styles: customStyles } = useMagicUpStyles();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPromptBank, setShowPromptBank] = useState(false);
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<DbProduct | null>(null);
  const [selectedStyle, setSelectedStyle] = useState("premium");
  const [productSearch, setProductSearch] = useState("");
  const [productPage, setProductPage] = useState(0);

  const {
    data: productsData,
    isLoading: productsLoading,
    isError: productsError,
    refetch: refetchProducts,
  } = useProducts({
    search: productSearch,
    page: productPage,
    pageSize: 12,
    onlyWithImages: true,
  });
  useCategories();
  const { data: variants } = useProductVariants(selectedProduct?.id || null);
  const products = productsData?.products || [];
  const colorVariants = (variants || []).filter((v) => v.color_hex);

  // Estilos da organização (Feature 8) substituem o preset embutido de mesmo slug:
  // o preset some da lista, para o cartão mostrar o mesmo prompt que o job usa.
  const allStyles = useMemo(() => {
    const custom = (customStyles ?? []).map((s) => ({
      id: s.slug,
      label: s.name,
      emoji: s.emoji,
      prompt: s.prompt,
    }));
    const customSlugs = new Set(custom.map((s) => s.id));
    // Defaults não têm prompt próprio; aplicam o smart prompt do estilo.
    return [
      ...DEFAULT_STYLE_OPTIONS.filter((s) => !customSlugs.has(s.id)).map((s) => ({
        ...s,
        prompt: undefined as string | undefined,
      })),
      ...custom,
    ];
  }, [customStyles]);

  const smartPrompt = useMemo(() => {
    if (!selectedProduct) return "";
    return buildSmartPrompt(selectedProduct, selectedStyle, "");
  }, [selectedProduct, selectedStyle]);

  const VARIATION_STYLES = ["premium", "lifestyle", "flatlay", "minimal"];

  const selectedStyleLabel = allStyles.find((s) => s.id === selectedStyle)?.label ?? selectedStyle;

  // Geração individual: mesmo pipeline da fila (`enqueue`), com o estilo escolhido.
  const handleGenerate = () => {
    const finalPrompt = prompt.trim() || smartPrompt;
    if (!finalPrompt) return;
    enqueueBatch.mutate(
      {
        prompt: finalPrompt,
        // O campo da tela mostra o prompt DESTE estilo; a edge recebe o mesmo texto.
        stylePrompts: { [selectedStyle]: finalPrompt },
        productName: selectedProduct?.name,
        productSku: selectedProduct?.sku,
        styles: [selectedStyle],
      },
      {
        onSuccess: () =>
          navigate("/magicup/jobs", {
            state: { styleLabel: selectedStyleLabel, prompt: finalPrompt },
          }),
      },
    );
  };

  const handleGenerateBatch = () => {
    const finalPrompt = prompt.trim() || smartPrompt;
    if (!finalPrompt) return;
    enqueueBatch.mutate(
      {
        prompt: finalPrompt,
        // Cada variação recebe o smart prompt do seu próprio estilo.
        stylePrompts: selectedProduct
          ? Object.fromEntries(
              VARIATION_STYLES.map((style) => [
                style,
                buildSmartPrompt(selectedProduct, style, ""),
              ]),
            )
          : undefined,
        productName: selectedProduct?.name,
        productSku: selectedProduct?.sku,
        styles: VARIATION_STYLES,
      },
      { onSuccess: () => navigate("/magicup/jobs") },
    );
  };

  const applySmartPrompt = () => {
    if (smartPrompt) {
      promptAutomatico.current = smartPrompt;
      setPrompt(smartPrompt);
    }
  };

  // Troca de produto preserva o que o usuário digitou; só o texto automático é refeito.
  const selecionarProduto = (product: DbProduct | null) => {
    const anterior = promptAutomatico.current;
    const novo = product ? buildSmartPrompt(product, selectedStyle, "") : "";
    promptAutomatico.current = novo;
    setPrompt((atual) => (!atual.trim() || atual === anterior ? novo : atual));
    setSelectedProduct(product);
  };

  // Prompts vindos do Banco de Prompts (/magicup/prompts) via state.
  const incomingPrompt = (location.state as { prompt?: string } | null)?.prompt;
  useEffect(() => {
    if (incomingPrompt) {
      promptAutomatico.current = incomingPrompt;
      setPrompt(incomingPrompt);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [incomingPrompt, navigate, location.pathname]);

  const filteredPrompts = SAMPLE_PROMPTS.filter(
    (p) => selectedCategory === "Todos" || p.category === selectedCategory,
  );

  return (
    <div className="h-[calc(100dvh-var(--app-topbar))] flex flex-col">
      <div className="h-12 bg-surface-1 border-b border-border flex items-center px-4 md:px-6 shrink-0">
        <Sparkles className="w-4 h-4 text-primary " />
        <PageTitle>Gerar Imagem</PageTitle>
      </div>

      <div className="flex-1 min-h-0 flex flex-col overflow-y-auto md:flex-row md:overflow-hidden">
        <MagicUpLeftPanel
          selectedProduct={selectedProduct}
          setSelectedProduct={selecionarProduto}
          colorVariants={colorVariants}
          selectedStyle={selectedStyle}
          setSelectedStyle={setSelectedStyle}
          smartPrompt={smartPrompt}
          applySmartPrompt={applySmartPrompt}
          setPrompt={setPrompt}
          onOpenProductPicker={() => setShowProductPicker(true)}
          customStyles={(customStyles ?? []).map((s) => ({
            id: s.slug,
            label: s.name,
            emoji: s.emoji,
            prompt: s.prompt,
          }))}
        />

        <div className="flex-none md:flex-1 min-w-0 flex flex-col">
          {/* Prompt input */}
          <div className="p-4 border-b border-border">
            <div className="flex gap-3">
              <div className="flex-1 min-w-0">
                <Textarea
                  aria-label="Prompt da imagem"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder={
                    selectedProduct
                      ? `Descreva detalhes extras para "${selectedProduct.name}" ou use o prompt inteligente...`
                      : "Descreva a imagem publicitária que você deseja gerar..."
                  }
                  className="h-28 resize-none"
                />
                <div className="mt-2 flex flex-wrap justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowPromptBank(!showPromptBank)}
                  >
                    <Wand2 className="w-4.5 h-4.5" /> Prompts
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleGenerateBatch}
                    disabled={enqueueBatch.isPending || (!prompt.trim() && !smartPrompt)}
                    aria-describedby={!prompt.trim() && !smartPrompt ? "motivo-gerar" : undefined}
                  >
                    <Layers className="w-4.5 h-4.5" /> Gerar lote
                  </Button>
                  <Button
                    size="sm"
                    className=""
                    onClick={handleGenerate}
                    disabled={enqueueBatch.isPending || (!prompt.trim() && !smartPrompt)}
                    aria-describedby={!prompt.trim() && !smartPrompt ? "motivo-gerar" : undefined}
                  >
                    <Send className="w-4.5 h-4.5" /> Gerar
                  </Button>
                </div>
                {!prompt.trim() && !smartPrompt && (
                  <p
                    id="motivo-gerar"
                    className="text-caption text-muted-foreground text-right mt-1"
                  >
                    Escreva um prompt ou escolha um produto para gerar.
                  </p>
                )}
              </div>
            </div>
            <div className="flex gap-2 mt-3 flex-wrap">
              {selectedProduct && (
                <Button
                  variant="outline"
                  size="xs"
                  onClick={applySmartPrompt}
                  className="rounded-full border-primary/30 bg-primary/10 text-primary hover:bg-primary/20"
                >
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" /> Prompt Inteligente
                </Button>
              )}
              {allStyles.slice(0, 6).map((style) => (
                <Button
                  key={style.id}
                  variant="outline"
                  size="xs"
                  onClick={() => {
                    setSelectedStyle(style.id);
                    if (selectedProduct) {
                      const promptBody =
                        style.prompt ?? buildSmartPrompt(selectedProduct, style.id, "");
                      promptAutomatico.current = promptBody;
                      setPrompt(promptBody);
                    }
                  }}
                  title={style.prompt ?? `Estilo ${style.label}`}
                  aria-pressed={selectedStyle === style.id}
                  className={`rounded-full ${
                    selectedStyle === style.id
                      ? "bg-primary/20 border-primary/40 text-primary"
                      : "bg-surface-2 border-border text-muted-foreground"
                  }`}
                >
                  {style.emoji} {style.label}
                </Button>
              ))}
            </div>
          </div>

          {/* Prompt Bank */}
          <AnimatePresence>
            {showPromptBank && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 240, opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="border-b border-border overflow-hidden"
              >
                <div className="p-4 h-full overflow-auto">
                  <div className="flex gap-2 mb-3 overflow-x-auto pb-2">
                    <FilterChip
                      active={selectedCategory === "Todos"}
                      onClick={() => setSelectedCategory("Todos")}
                    >
                      Todos
                    </FilterChip>
                    {PROMPT_CATEGORIES.map((cat) => (
                      <FilterChip
                        key={cat}
                        active={selectedCategory === cat}
                        onClick={() => setSelectedCategory(cat)}
                      >
                        {cat}
                      </FilterChip>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {filteredPrompts.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          if (selectedProduct) {
                            setPrompt(
                              p.prompt
                                .replace("{product}", selectedProduct.name)
                                .replace(
                                  "{technique}",
                                  selectedProduct.engraving_type || "personalização",
                                )
                                .replace("{logo}", "logo do cliente"),
                            );
                          } else {
                            setPrompt(p.prompt);
                          }
                          setShowPromptBank(false);
                        }}
                        className="text-left p-3 rounded-lg bg-surface-2 border border-border hover:border-primary/40 transition-colors"
                      >
                        <h4 className="text-xs font-semibold text-foreground">{p.title}</h4>
                        <p className="text-caption leading-[18px] text-muted-foreground mt-1 line-clamp-2">
                          {p.prompt}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex-1 overflow-auto p-4">
            {jobsError ? (
              <ErrorState
                title="Não foi possível carregar a fila de gerações"
                onRetry={() => void refetchJobs()}
              />
            ) : (
              <MagicUpResultsGrid
                jobs={jobs}
                jobsLoading={jobsLoading}
                selectedProduct={selectedProduct}
                onOpenProductPicker={() => setShowProductPicker(true)}
              />
            )}
          </div>
        </div>
      </div>

      <MagicUpProductPickerModal
        open={showProductPicker}
        onClose={() => setShowProductPicker(false)}
        products={products}
        productsLoading={productsLoading}
        productsError={productsError}
        onRetryProducts={() => void refetchProducts()}
        productSearch={productSearch}
        setProductSearch={setProductSearch}
        productPage={productPage}
        setProductPage={setProductPage}
        totalProducts={productsData?.total || 0}
        onSelect={(product) => {
          selecionarProduto(product);
          setShowProductPicker(false);
        }}
      />
    </div>
  );
};

export default MagicUpGenerate;
