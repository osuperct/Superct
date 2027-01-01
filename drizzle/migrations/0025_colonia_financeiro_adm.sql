CREATE OR REPLACE FUNCTION public.colonia_financeiro_adm()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT private.has_role(auth.uid(), 'adm'::public.app_role) THEN
    RAISE EXCEPTION 'Acesso restrito à administração.';
  END IF;

  RETURN (
    WITH confirmados AS (
      SELECT id, nome_responsavel, nome_crianca, telefone, valor, dias
      FROM public.colonia_pedidos
      WHERE status = 'confirmado'
    ),
    totais AS (
      SELECT
        lower(regexp_replace(btrim(nome_crianca), '\\s+', ' ', 'g')) AS chave,
        telefone,
        min(btrim(nome_crianca)) AS nome_crianca,
        min(btrim(nome_responsavel)) AS nome_responsavel,
        sum(valor) AS valor,
        count(*) AS pedidos
      FROM confirmados
      GROUP BY 1, 2
    ),
    dias AS (
      SELECT
        lower(regexp_replace(btrim(c.nome_crianca), '\\s+', ' ', 'g')) AS chave,
        c.telefone,
        array_agg(DISTINCT d ORDER BY d) AS dias
      FROM confirmados c
      CROSS JOIN LATERAL unnest(c.dias) AS t(d)
      GROUP BY 1, 2
    )
    SELECT jsonb_build_object(
      'total', COALESCE((SELECT sum(valor) FROM confirmados), 0),
      'pedidos', (SELECT count(*) FROM confirmados),
      'participantes', COALESCE((
        SELECT jsonb_agg(
          jsonb_build_object(
            'nome_crianca', t.nome_crianca,
            'nome_responsavel', t.nome_responsavel,
            'telefone', t.telefone,
            'dias', d.dias,
            'valor', t.valor,
            'pedidos', t.pedidos
          ) ORDER BY t.nome_crianca, t.telefone
        )
        FROM totais t
        JOIN dias d ON d.chave = t.chave AND d.telefone = t.telefone
      ), '[]'::jsonb)
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.colonia_financeiro_adm() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.colonia_financeiro_adm() TO authenticated, service_role;