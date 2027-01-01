CREATE OR REPLACE FUNCTION public.colonia_criar_pedido(_nome_responsavel text, _nome_crianca text, _telefone text, _quantidade integer, _dias date[], _forma text, _mime text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_id uuid := gen_random_uuid();
  v_token uuid := gen_random_uuid();
  v_tel text := regexp_replace(coalesce(_telefone, ''), '\D', '', 'g');
  v_resp text := btrim(coalesce(_nome_responsavel, ''));
  v_crianca text := btrim(coalesce(_nome_crianca, ''));
  v_dias date[];
  v_ext text;
  v_caminho text;
BEGIN
  IF length(v_resp) NOT BETWEEN 2 AND 100 THEN RAISE EXCEPTION 'Preencha o nome do responsável.'; END IF;
  IF length(v_crianca) NOT BETWEEN 2 AND 100 THEN RAISE EXCEPTION 'Preencha o nome da criança.'; END IF;
  IF v_tel !~ '^[0-9]{10,13}$' THEN RAISE EXCEPTION 'Preencha um telefone com DDD.'; END IF;
  IF _quantidade IS NULL OR _quantidade NOT IN (1, 5, 10) THEN RAISE EXCEPTION 'Pacote inválido.'; END IF;
  SELECT array_agg(d ORDER BY d) INTO v_dias FROM (SELECT DISTINCT d FROM unnest(coalesce(_dias, '{}'::date[])) AS t(d)) s;
  IF coalesce(cardinality(v_dias), 0) <> _quantidade OR cardinality(_dias) <> _quantidade
     OR EXISTS (SELECT 1 FROM unnest(v_dias) AS t(d) WHERE d IS NULL OR d < DATE '2027-01-11' OR d > DATE '2027-01-22' OR extract(isodow FROM d) > 5) THEN
    RAISE EXCEPTION 'Selecione exatamente % dia(s) da colônia.', _quantidade;
  END IF;
  IF _forma = 'Pix' THEN
    v_ext := CASE _mime WHEN 'image/jpeg' THEN 'jpg' WHEN 'image/png' THEN 'png' WHEN 'image/webp' THEN 'webp' WHEN 'application/pdf' THEN 'pdf' END;
    IF v_ext IS NULL THEN RAISE EXCEPTION 'Anexe o comprovante do Pix.'; END IF;
    v_caminho := v_id::text || '/comprovante.' || v_ext;
  ELSIF _forma IS DISTINCT FROM 'Cartão' THEN
    RAISE EXCEPTION 'Forma de pagamento inválida.';
  END IF;
  INSERT INTO public.colonia_pedidos (id, nome_responsavel, nome_crianca, telefone, quantidade, dias, valor, forma, comprovante, token_hash)
  VALUES (v_id, v_resp, v_crianca, v_tel, _quantidade, v_dias,
          CASE _quantidade WHEN 1 THEN 60 WHEN 5 THEN 250 ELSE 400 END,
          _forma, v_caminho, encode(sha256(convert_to(v_token::text, 'UTF8')), 'hex'));
  RETURN jsonb_build_object('id', v_id, 'token', v_token, 'caminho', v_caminho);
END $$;

CREATE OR REPLACE FUNCTION public.colonia_upload_permitido(_nome text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.colonia_pedidos p
    WHERE p.comprovante = _nome AND p.status = 'aguardando_pagamento' AND p.created_at > now() - interval '1 hour');
$$;

CREATE OR REPLACE FUNCTION public.colonia_concluir_pedido(_id uuid, _token uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.colonia_pedidos%ROWTYPE;
BEGIN
  SELECT * INTO p FROM public.colonia_pedidos WHERE id = _id;
  IF NOT FOUND OR _token IS NULL OR p.token_hash <> encode(sha256(convert_to(_token::text, 'UTF8')), 'hex')
     OR p.created_at < now() - interval '1 hour' THEN
    RAISE EXCEPTION 'Não foi possível validar o pedido.';
  END IF;
  IF p.comprovante IS NULL THEN RAISE EXCEPTION 'Este pedido não possui comprovante Pix.'; END IF;
  IF p.status IN ('confirmado', 'comprovante_enviado') THEN RETURN p.id; END IF;
  IF NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id = 'colonia-comprovantes' AND o.name = p.comprovante) THEN
    RAISE EXCEPTION 'O comprovante não foi recebido. Envie novamente.';
  END IF;
  UPDATE public.colonia_pedidos SET status = 'comprovante_enviado' WHERE id = p.id AND status = 'aguardando_pagamento';
  RETURN p.id;
END $$;

REVOKE ALL ON FUNCTION public.colonia_criar_pedido(text, text, text, integer, date[], text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.colonia_upload_permitido(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.colonia_concluir_pedido(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.colonia_criar_pedido(text, text, text, integer, date[], text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.colonia_upload_permitido(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.colonia_concluir_pedido(uuid, uuid) TO anon, authenticated;

DROP POLICY IF EXISTS colonia_comprovante_envio ON storage.objects;
CREATE POLICY colonia_comprovante_envio ON storage.objects FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id = 'colonia-comprovantes' AND public.colonia_upload_permitido(name));