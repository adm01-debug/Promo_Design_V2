/**
 * Privacidade e teto de volume do que vai para o Sentry (serviço externo).
 *
 * Decisão do dono em 25/12/2026: o monitoramento de erros usa o Sentry online
 * (organização `promobrindes`, dados na Europa). Regra da casa: nenhuma
 * informação de pessoa sai do sistema — só o erro técnico. Este módulo é a
 * última barreira antes do envio.
 *
 * Limite conhecido: a máscara reconhece FORMATO (e-mail, CPF, telefone, token,
 * valor de chave do Postgres). Nome de pessoa em texto livre não tem formato e
 * não é reconhecido — por isso mensagem de erro não deve carregar nome.
 * Número de 10 ou 11 dígitos é tratado como telefone/CPF mesmo quando é só um
 * código: errar para o lado de esconder é o comportamento desejado.
 */

import type { BrowserOptions, Breadcrumb, ErrorEvent } from "@sentry/react";

const PADROES: Array<[RegExp, string]> = [
  // Token JWT (sessão do Supabase) — nunca pode sair.
  [/eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g, "[token]"],
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "[email]"],
  // Detalhe de erro do Postgres: `Key (nome)=(Maria da Silva) already exists`.
  // O valor entre parênteses é dado de cadastro, qualquer que seja a coluna.
  [/\)=\([^)]{1,200}\)/g, ")=([valor])"],
  // CPF com ou sem pontuação.
  [/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, "[cpf]"],
  // Telefone com o código do país colado no DDD (`+5511987654321`): o padrão
  // geral abaixo exige uma fronteira antes do DDD, que não existe neste formato.
  [/\+?\b55[\s.-]?\(?[1-9]\d\)?[\s.-]?9?\d{4}[\s.-]?\d{4}\b/g, "[telefone]"],
  // Telefone brasileiro: +55, DDD e 8 ou 9 dígitos.
  [/(?:\+?55\s?)?\(?\b[1-9]\d\)?[\s.-]?9?\d{4}[\s.-]?\d{4}\b/g, "[telefone]"],
];

/** Troca e-mail, CPF, telefone, token e valor de chave do Postgres por marcadores. */
export function mascararTexto(texto: string): string {
  let saida = texto;
  for (const [padrao, marcador] of PADROES) saida = saida.replace(padrao, marcador);
  return saida;
}

const PROFUNDIDADE_MAXIMA = 6;

/** Query string e fragmento de qualquer endereço citado no meio de um texto. */
const ENDERECO_COM_QUERY = /((?:https?:\/\/|\/)[^\s"'?#]*)[?#][^\s"']*/g;
/** Nome de arquivo no Storage: costuma levar nome de cliente ou de pessoa. */
const ARQUIVO_NO_STORAGE =
  /(\/storage\/v1\/(?:render\/image|object)\/(?:(?:public|sign|authenticated|upload\/sign)\/)?[^/\s"'?#]+\/)[^\s"'?#]+/g;
/** Links públicos em que o próprio caminho é a chave de acesso. */
const ROTA_COM_TOKEN = /(\/(?:mockup\/approve|brand\/public)\/)[^/\s"'?#]+/gi;
/** Texto visível copiado pela trilha de clique e pelos spans de interação. */
const ATRIBUTO_DE_ELEMENTO = /\[(aria-label|title|alt|name)="[\s\S]*?"\]/g;
/** `Failing row contains (...)` do Postgres traz a linha inteira do cadastro. */
const LINHA_DO_POSTGRES = /(Failing row contains )\([\s\S]*\)/g;
/** Campo cujo valor é segredo, tenha o formato que tiver. */
const CHAVE_DE_SEGREDO = /token|secret|senha|password|authorization|api[-_]?key|cookie/i;

/** `mascararTexto` mais o que não tem formato de dado pessoal mas costuma carregar um. */
export function limparTexto(texto: string): string {
  return mascararTexto(
    texto
      .replace(ENDERECO_COM_QUERY, "$1")
      .replace(ARQUIVO_NO_STORAGE, "$1[arquivo]")
      .replace(ROTA_COM_TOKEN, "$1[codigo]")
      .replace(ATRIBUTO_DE_ELEMENTO, "[$1]")
      .replace(LINHA_DO_POSTGRES, "$1([valor])"),
  );
}

/**
 * Aplica `limparTexto` em todo texto de um valor qualquer e esconde campo de
 * segredo. Abaixo da profundidade máxima o conteúdo é cortado em vez de sair
 * sem máscara.
 */
export function mascararValor(valor: unknown, profundidade = 0): unknown {
  if (typeof valor === "string") return limparTexto(valor);
  if (valor === null || typeof valor !== "object") return valor;
  if (profundidade >= PROFUNDIDADE_MAXIMA) return "[cortado]";
  if (Array.isArray(valor)) return valor.map((item) => mascararValor(item, profundidade + 1));
  const saida: Record<string, unknown> = {};
  for (const [chave, item] of Object.entries(valor as Record<string, unknown>)) {
    saida[chave] =
      CHAVE_DE_SEGREDO.test(chave) && item != null
        ? "[segredo]"
        : mascararValor(item, profundidade + 1);
  }
  return saida;
}

/**
 * Tira a query string e o fragmento de um endereço. As chamadas ao banco levam
 * o filtro na query (`?nome=ilike.*maria*`), e nome não tem formato para a
 * máscara reconhecer: o trecho inteiro sai.
 */
export function semQueryString(url: string): string {
  const corte = url.search(/[?#]/);
  return corte === -1 ? url : url.slice(0, corte);
}

/** Atributos de span com query, fragmento, Referer ou dado do usuário além do id. */
const ATRIBUTOS_DESCARTADOS = /(^|\.)(query|fragment|referer)$|^user\.(?!id$)/;
/** Atributos de span que carregam um endereço. */
const ATRIBUTOS_DE_ENDERECO = /(^|\.)(url|full|target|route|path|name|description)$|url/i;

/**
 * Limpa um span de desempenho antes do envio: tira a query string do nome e dos
 * atributos de endereço e passa a máscara no resto. Spans não passam pelo
 * `beforeSend` dos erros, então precisam de limpeza própria.
 */
export function limparSpan<T extends { name: string; attributes: Record<string, unknown> }>(
  span: T,
): T {
  span.name = limparTexto(span.name.replace(/[?#]\S*/g, ""));
  const atributos: Record<string, unknown> = {};
  for (const [chave, valor] of Object.entries(span.attributes ?? {})) {
    if (ATRIBUTOS_DESCARTADOS.test(chave)) continue;
    if (typeof valor === "string") {
      atributos[chave] = limparTexto(
        ATRIBUTOS_DE_ENDERECO.test(chave) ? valor.replace(/[?#]\S*/g, "") : valor,
      );
    } else {
      atributos[chave] = mascararValor(valor);
    }
  }
  span.attributes = atributos as T["attributes"];
  return span;
}

/**
 * Teto de eventos enviados por aba.
 *
 * O plano gratuito do Sentry aceita 5.000 erros por mês somando TODOS os
 * sistemas e não tem limite de taxa por projeto (isso é do plano Business).
 * Sem este teto, uma tela em laço de erro gastaria a cota do mês em minutos.
 *
 * - O MESMO erro sai no máximo `tetoRepeticao` vezes enquanto a aba estiver
 *   aberta (não zera: laço de erro não volta a gastar cota).
 * - Erros DIFERENTES saem no máximo `tetoTotal` vezes por janela; a janela zera
 *   para que uma aba aberta o dia inteiro continue relatando erro novo.
 */
export const TETO_EVENTOS_POR_JANELA = 20;
export const TETO_REPETICAO_POR_ABA = 2;
export const JANELA_DO_TETO_MS = 60 * 60 * 1000;
/** Limite de assinaturas lembradas; acima disso a aba para de enviar. */
const MAXIMO_DE_ASSINATURAS = 500;

export function criarTetoPorSessao(
  tetoTotal = TETO_EVENTOS_POR_JANELA,
  tetoRepeticao = TETO_REPETICAO_POR_ABA,
  janelaMs = JANELA_DO_TETO_MS,
  agora: () => number = Date.now,
): (assinatura: string) => boolean {
  let inicioDaJanela = agora();
  let enviadosNaJanela = 0;
  const repeticoes = new Map<string, number>();
  return (assinatura: string): boolean => {
    const instante = agora();
    if (instante - inicioDaJanela >= janelaMs) {
      inicioDaJanela = instante;
      enviadosNaJanela = 0;
    }
    if (enviadosNaJanela >= tetoTotal) return false;
    const vezes = repeticoes.get(assinatura) ?? 0;
    if (vezes >= tetoRepeticao) return false;
    if (vezes === 0 && repeticoes.size >= MAXIMO_DE_ASSINATURAS) return false;
    repeticoes.set(assinatura, vezes + 1);
    enviadosNaJanela += 1;
    return true;
  };
}

/** Limpa uma trilha (breadcrumb). O que foi escrito no console não sai. */
export function limparTrilha(trilha: Breadcrumb): Breadcrumb | null {
  if (trilha.category === "console") return null;
  if (typeof trilha.message === "string") trilha.message = limparTexto(trilha.message);
  if (trilha.data) {
    const dados = mascararValor(trilha.data) as Record<string, unknown>;
    for (const chave of ["url", "to", "from"]) {
      const valor = dados[chave];
      if (typeof valor === "string") dados[chave] = semQueryString(valor);
    }
    trilha.data = dados;
  }
  return trilha;
}

/** Última passagem pelo evento de erro antes do envio. */
export function limparEvento(evento: ErrorEvent): ErrorEvent {
  if (typeof evento.message === "string") evento.message = limparTexto(evento.message);
  if (evento.logentry) evento.logentry = mascararValor(evento.logentry) as typeof evento.logentry;
  if (evento.transaction) evento.transaction = limparTexto(evento.transaction);
  for (const excecao of evento.exception?.values ?? []) {
    if (typeof excecao.value === "string") excecao.value = limparTexto(excecao.value);
    if (excecao.mechanism?.data) {
      excecao.mechanism.data = mascararValor(
        excecao.mechanism.data,
      ) as typeof excecao.mechanism.data;
    }
    for (const quadro of excecao.stacktrace?.frames ?? []) {
      if (quadro.filename) quadro.filename = limparTexto(quadro.filename);
      if (quadro.abs_path) quadro.abs_path = limparTexto(quadro.abs_path);
    }
  }
  // Objeto lançado como erro (ex.: resposta do banco) vem inteiro em
  // `__serialized__`, com a linha do cadastro junto: só código e mensagem saem.
  const serializado = evento.extra?.__serialized__;
  if (evento.extra && serializado !== undefined) {
    const { code, message } = Object(serializado) as { code?: unknown; message?: unknown };
    evento.extra.__serialized__ = { code, message };
  }
  if (evento.extra) evento.extra = mascararValor(evento.extra) as typeof evento.extra;
  if (evento.contexts) evento.contexts = mascararValor(evento.contexts) as typeof evento.contexts;
  if (evento.tags) evento.tags = mascararValor(evento.tags) as typeof evento.tags;
  if (evento.breadcrumbs) {
    evento.breadcrumbs = evento.breadcrumbs.flatMap((trilha) => limparTrilha(trilha) ?? []);
  }
  if (evento.request) {
    const navegador = evento.request.headers?.["User-Agent"];
    evento.request = {
      url: evento.request.url ? limparTexto(semQueryString(evento.request.url)) : undefined,
      headers: navegador ? { "User-Agent": navegador } : undefined,
    };
  }
  if (evento.user) evento.user = evento.user.id === undefined ? {} : { id: evento.user.id };
  return evento;
}

/**
 * Opções do `Sentry.init` que garantem privacidade e teto de volume.
 *
 * Sem gravação de tela. A partir do SDK 11 a coleta vem LIGADA por padrão (IP,
 * cookies, cabeçalhos, corpo e query string): cada categoria é desligada às
 * claras. Não remover.
 */
export function opcoesDePrivacidade() {
  const cabeNoTeto = criarTetoPorSessao();
  return {
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
    dataCollection: {
      userInfo: false,
      cookies: false,
      // Só o navegador e o sistema de quem teve o erro (ajuda a reproduzir).
      httpHeaders: { allow: ["user-agent"] },
      httpBodies: [],
      urlQueryParams: false,
      graphQL: { document: false, variables: false },
      genAI: { inputs: false, outputs: false },
      mcp: { inputs: false, outputs: false },
      databaseQueryData: false,
      queues: false,
      stackFrameVariables: false,
    },
    beforeBreadcrumb: limparTrilha,
    beforeSend(evento: ErrorEvent): ErrorEvent | null {
      const limpo = limparEvento(evento);
      const excecao = limpo.exception?.values?.[0];
      const assinatura = `${excecao?.type ?? ""}|${excecao?.value ?? limpo.message ?? ""}`;
      return cabeNoTeto(assinatura.slice(0, 300)) ? limpo : null;
    },
    beforeSendSpan: limparSpan,
    // Erro que nasce em extensão do navegador não é defeito nosso.
    denyUrls: [/^chrome-extension:\/\//, /^moz-extension:\/\//, /^safari(-web)?-extension:\/\//],
  } satisfies BrowserOptions;
}
