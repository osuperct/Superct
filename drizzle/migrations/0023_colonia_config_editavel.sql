CREATE TABLE public.colonia_config (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  ativo boolean NOT NULL DEFAULT true,
  promo_ate date NOT NULL DEFAULT DATE '2027-01-04',
  promo_1 integer NOT NULL DEFAULT 60 CHECK (promo_1 > 0),
  promo_5 integer NOT NULL DEFAULT 250 CHECK (promo_5 > 0),
  promo_10 integer NOT NULL DEFAULT 400 CHECK (promo_10 > 0),
  normal_1 integer NOT NULL DEFAULT 70 CHECK (normal_1 > 0),
  normal_5 integer NOT NULL DEFAULT 300 CHECK (normal_5 > 0),
  normal_10 integer NOT NULL DEFAULT 500 CHECK (normal_10 > 0),
  link_promo_1 text NOT NULL DEFAULT '' CHECK (link_promo_1 = '' OR (link_promo_1 ~ '^https://' AND length(link_promo_1) <= 300)),
  link_promo_5 text NOT NULL DEFAULT '' CHECK (link_promo_5 = '' OR (link_promo_5 ~ '^https://' AND length(link_promo_5) <= 300)),
  link_promo_10 text NOT NULL DEFAULT '' CHECK (link_promo_10 = '' OR (link_promo_10 ~ '^https://' AND length(link_promo_10) <= 300)),
  link_normal_1 text NOT NULL DEFAULT '' CHECK (link_normal_1 = '' OR (link_normal_1 ~ '^https://' AND length(link_normal_1) <= 300)),
  link_normal_5 text NOT NULL DEFAULT '' CHECK (link_normal_5 = '' OR (link_normal_5 ~ '^https://' AND length(link_normal_5) <= 300)),
  link_normal_10 text NOT NULL DEFAULT '' CHECK (link_normal_10 = '' OR (link_normal_10 ~ '^https://' AND length(link_normal_10) <= 300)),
  banner_data text NOT NULL DEFAULT '11 A 22 DE JANEIRO — 13:00 ÀS 17:00' CHECK (length(banner_data) <= 80),
  banner_titulo text NOT NULL DEFAULT 'GARANTA A VAGA DA SUA CRIANÇA!' CHECK (length(banner_titulo) BETWEEN 1 AND 80),
  banner_frase text NOT NULL DEFAULT 'Brincadeiras, desafios e circuitos para ser SUPER!' CHECK (length(banner_frase) <= 160),
  compra_titulo text NOT NULL DEFAULT 'COLÔNIA DE FÉRIAS 2027' CHECK (length(compra_titulo) BETWEEN 1 AND 80),
  compra_subtitulo text NOT NULL DEFAULT 'Edição Heróis · 11 a 22 de janeiro · 13h às 17h' CHECK (length(compra_subtitulo) <= 160),
  compra_aviso text NOT NULL DEFAULT 'Levar lanchinho. Rua Geraldo Marcolini, 1609.' CHECK (length(compra_aviso) <= 300),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.colonia_config TO anon, authenticated;
GRANT UPDATE ON public.colonia_config TO authenticated;
GRANT ALL ON public.colonia_config TO service_role;
ALTER TABLE public.colonia_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY colonia_config_leitura ON public.colonia_config FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY colonia_config_adm_update ON public.colonia_config FOR UPDATE TO authenticated
  USING ((select private.has_role((select auth.uid()), 'adm'::app_role)))
  WITH CHECK ((select private.has_role((select auth.uid()), 'adm'::app_role)));
CREATE TRIGGER colonia_config_updated BEFORE UPDATE ON public.colonia_config FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.colonia_config (id, link_promo_1, link_promo_5, link_promo_10) VALUES
  (1, 'https://checkout.infinitepay.io/super_ct/gKKzZ6a3fu', 'https://checkout.infinitepay.io/super_ct/5tTthf9a90', 'https://checkout.infinitepay.io/super_ct/opcKIB4U6U');

DO $$
DECLARE c record;
BEGIN
  FOR c IN SELECT conname FROM pg_constraint WHERE conrelid = 'public.colonia_pedidos'::regclass AND contype = 'c' AND pg_get_constraintdef(oid) ILIKE '%valor%CASE%' LOOP
    EXECUTE format('ALTER TABLE public.colonia_pedidos DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;
ALTER TABLE public.colonia_pedidos ADD CONSTRAINT colonia_pedidos_valor_positivo CHECK (valor > 0);

CREATE OR REPLACE FUNCTION public.colonia_criar_pedido(_nome_responsavel text, _nome_crianca text, _telefone text, _quantidade integer, _dias date[], _forma text, _mime text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_id uuid := gen_random_uuid();
  v_token uuid := gen_random_uuid();
  v_tel text := regexp_replace(coalesce(_telefone, ''), '\D', '', 'g');
  v_resp text := btrim(coalesce(_nome_responsavel, ''));
  v_crianca text := btrim(coalesce(_nome_crianca, ''));
  v_dias date[];
  v_ext text;
  v_caminho text;
  v_cfg public.colonia_config;
  v_promo boolean;
  v_valor integer;
BEGIN
  SELECT * INTO v_cfg FROM public.colonia_config WHERE id = 1;
  IF NOT FOUND OR NOT v_cfg.ativo THEN RAISE EXCEPTION 'A colônia de férias está com as vendas encerradas.'; END IF;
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
  v_promo := (now() AT TIME ZONE 'America/Sao_Paulo')::date <= v_cfg.promo_ate;
  v_valor := CASE _quantidade
    WHEN 1 THEN CASE WHEN v_promo THEN v_cfg.promo_1 ELSE v_cfg.normal_1 END
    WHEN 5 THEN CASE WHEN v_promo THEN v_cfg.promo_5 ELSE v_cfg.normal_5 END
    ELSE CASE WHEN v_promo THEN v_cfg.promo_10 ELSE v_cfg.normal_10 END END;
  INSERT INTO public.colonia_pedidos (id, nome_responsavel, nome_crianca, telefone, quantidade, dias, valor, forma, comprovante, token_hash)
  VALUES (v_id, v_resp, v_crianca, v_tel, _quantidade, v_dias, v_valor,
          _forma, v_caminho, encode(sha256(convert_to(v_token::text, 'UTF8')), 'hex'));
  RETURN jsonb_build_object('id', v_id, 'token', v_token, 'caminho', v_caminho, 'valor', v_valor);
END $function$;