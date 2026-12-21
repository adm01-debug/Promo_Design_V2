-- Resgatado de volume Docker orfao (esquema 21069706ebd5); NAO e migration.
-- Itens: FUNCTION:f_named, FUNCTION:f_named2, FUNCTION:f_pos
-- Bancos de origem (exemplos): dcb26d9009a1/t (+0)

CREATE FUNCTION public.f_named(_os public.t_os, _prev text) RETURNS jsonb
    LANGUAGE sql STABLE
    AS $$ select jsonb_build_object('n', _os.os_number) $$;
CREATE FUNCTION public.f_named2(_os public.t_os, _prev text) RETURNS jsonb
    LANGUAGE sql STABLE
    AS $$ select jsonb_build_object('n', _os.os_number) $$;
CREATE FUNCTION public.f_pos(_os public.t_os, _prev text) RETURNS jsonb
    LANGUAGE sql STABLE
    AS $_$ select jsonb_build_object('n', $1.os_number) $_$;
