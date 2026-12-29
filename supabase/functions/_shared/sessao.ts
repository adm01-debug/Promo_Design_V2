/**
 * Quem está chamando a função, conforme o servidor de login.
 *
 * Toda função que age em nome de um usuário usa este ajudante: o identificador
 * sai da resposta do servidor de login, nunca do texto do cabeçalho.
 */

interface RespostaDeUsuario {
  data: { user: { id: string } | null };
  error: { message: string; status?: number } | null;
}

export interface ServidorDeLogin {
  getUser(jwt: string): Promise<RespostaDeUsuario>;
}

/**
 * Devolve o id do usuário da sessão ou `null` quando não há sessão válida.
 * Servidor de login fora do ar lança erro: não é "não autorizado", é falha.
 */
export async function usuarioDaSessao(
  login: ServidorDeLogin,
  authorization: string | null,
): Promise<string | null> {
  const jwt = /^Bearer\s+(\S+)$/i.exec(authorization ?? "")?.[1];
  if (!jwt) return null;
  const { data, error } = await login.getUser(jwt);
  if (error) {
    if (!error.status || error.status >= 500) {
      throw new Error(`servidor de login indisponivel: ${error.message}`);
    }
    return null;
  }
  return data.user?.id ?? null;
}
