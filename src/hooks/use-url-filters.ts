import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";

const lerDoEndereco = <T extends Record<string, string>>(padrao: T): T => {
  const busca = new URLSearchParams(window.location.search);
  const lido = { ...padrao };
  for (const chave of Object.keys(padrao) as (keyof T)[]) {
    const valor = busca.get(chave as string);
    if (valor !== null) lido[chave] = valor as T[keyof T];
  }
  return lido;
};

/**
 * Filtros de tela guardados no endereco: sobrevivem a recarregar e ao Voltar.
 * `padrao` deve ser constante declarada fora do componente.
 * Chave com valor igual ao padrao sai do endereco.
 */
export function useUrlFilters<T extends Record<string, string>>(
  padrao: T,
): [T, (patch: Partial<T>) => void] {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const [valores, setValores] = useState<T>(() => lerDoEndereco(padrao));
  const padraoRef = useRef(padrao);

  // Estado -> endereco
  useEffect(() => {
    const busca = new URLSearchParams(window.location.search);
    for (const chave of Object.keys(padraoRef.current)) {
      const valor = valores[chave];
      if (valor === undefined || valor === padraoRef.current[chave] || valor === "") {
        busca.delete(chave);
      } else {
        busca.set(chave, valor);
      }
    }
    const desejado = busca.toString();
    const atual = window.location.search.replace(/^\?/, "");
    if (desejado === atual) return;
    setParams(busca, { replace: true, state: location.state });
    // O endereco e lido no efeito de tras; aqui so os valores importam
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valores, setParams]);

  // Endereco -> estado (Voltar, link compartilhado)
  useEffect(() => {
    const lido = { ...padraoRef.current };
    for (const chave of Object.keys(padraoRef.current) as (keyof T)[]) {
      const valor = params.get(chave as string);
      if (valor !== null) lido[chave] = valor as T[keyof T];
    }
    setValores((anterior) => {
      const mudou = (Object.keys(lido) as (keyof T)[]).some((c) => lido[c] !== anterior[c]);
      return mudou ? lido : anterior;
    });
  }, [params]);

  const patch = useCallback((alteracao: Partial<T>) => {
    setValores((anterior) => ({ ...anterior, ...alteracao }));
  }, []);

  return [valores, patch];
}
