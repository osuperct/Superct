CREATE TABLE public.gosmao_partidas (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, aluno_id uuid NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE, iniciada_em timestamptz NOT NULL DEFAULT now(), finalizada_em timestamptz);
CREATE INDEX gosmao_partidas_user_idx ON public.gosmao_partidas(user_id, iniciada_em DESC);
CREATE INDEX gosmao_partidas_aluno_idx ON public.gosmao_partidas(aluno_id);
GRANT SELECT ON public.gosmao_partidas TO authenticated;
GRANT ALL ON public.gosmao_partidas TO service_role;
ALTER TABLE public.gosmao_partidas ENABLE ROW LEVEL SECURITY;
CREATE POLICY gosmao_partidas_own ON public.gosmao_partidas FOR SELECT TO authenticated USING (user_id=(select auth.uid()));
CREATE TABLE public.gosmao_recordes (aluno_id uuid PRIMARY KEY REFERENCES public.alunos(id) ON DELETE CASCADE, user_id uuid NOT NULL, pontos integer NOT NULL, segundos integer NOT NULL, vidas integer NOT NULL, danos integer NOT NULL, venceu boolean NOT NULL, atualizado_em timestamptz NOT NULL DEFAULT now());
CREATE INDEX gosmao_recordes_user_idx ON public.gosmao_recordes(user_id);
CREATE INDEX gosmao_recordes_top_idx ON public.gosmao_recordes(pontos DESC, atualizado_em, aluno_id);
GRANT SELECT ON public.gosmao_recordes TO authenticated;
GRANT ALL ON public.gosmao_recordes TO service_role;
ALTER TABLE public.gosmao_recordes ENABLE ROW LEVEL SECURITY;
CREATE POLICY gosmao_recordes_own ON public.gosmao_recordes FOR SELECT TO authenticated USING (user_id=(select auth.uid()));
CREATE FUNCTION public.gosmao_iniciar(p_aluno uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid(); partida uuid;
BEGIN
IF uid IS NULL OR NOT EXISTS(SELECT 1 FROM public.perfis p WHERE p.id=uid AND p.aprovado AND p.bloqueado_em IS NULL) OR NOT EXISTS(SELECT 1 FROM public.alunos a WHERE a.id=p_aluno AND a.user_id=uid) THEN RAISE EXCEPTION 'Entre com a conta aprovada responsável por esse aluno.'; END IF;
INSERT INTO public.gosmao_partidas(user_id,aluno_id) VALUES(uid,p_aluno) RETURNING id INTO partida;
RETURN partida;
END $$;
CREATE FUNCTION public.gosmao_finalizar(p_partida uuid,p_segundos integer,p_vidas integer,p_danos integer,p_venceu boolean) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE uid uuid:=auth.uid(); partida public.gosmao_partidas; pontos integer;
BEGIN
SELECT * INTO partida FROM public.gosmao_partidas WHERE id=p_partida AND user_id=uid FOR UPDATE;
IF uid IS NULL OR partida.id IS NULL OR partida.finalizada_em IS NOT NULL OR now()>partida.iniciada_em+interval '2 hours' THEN RAISE EXCEPTION 'Partida inválida ou já registrada.'; END IF;
IF NOT EXISTS(SELECT 1 FROM public.perfis p WHERE p.id=uid AND p.aprovado AND p.bloqueado_em IS NULL) OR NOT EXISTS(SELECT 1 FROM public.alunos a WHERE a.id=partida.aluno_id AND a.user_id=uid) THEN RAISE EXCEPTION 'Aluno não disponível nessa conta.'; END IF;
IF p_segundos IS NULL OR p_segundos NOT BETWEEN 0 AND 600 OR p_vidas IS NULL OR p_vidas NOT BETWEEN 0 AND 3 OR p_danos IS NULL OR p_danos NOT BETWEEN 0 AND 100 OR p_venceu IS NULL OR p_segundos>extract(epoch FROM now()-partida.iniciada_em)+3 OR (p_venceu AND p_segundos<120) THEN RAISE EXCEPTION 'Resultado inválido.'; END IF;
pontos:=p_segundos*10+p_vidas*150-p_danos*75+CASE WHEN p_venceu THEN 500 ELSE 0 END;
UPDATE public.gosmao_partidas SET finalizada_em=now() WHERE id=partida.id;
INSERT INTO public.gosmao_recordes(aluno_id,user_id,pontos,segundos,vidas,danos,venceu) VALUES(partida.aluno_id,uid,pontos,p_segundos,p_vidas,p_danos,p_venceu)
ON CONFLICT(aluno_id) DO UPDATE SET user_id=excluded.user_id,pontos=excluded.pontos,segundos=excluded.segundos,vidas=excluded.vidas,danos=excluded.danos,venceu=excluded.venceu,atualizado_em=now() WHERE excluded.pontos>gosmao_recordes.pontos;
RETURN pontos;
END $$;
CREATE FUNCTION public.gosmao_ranking() RETURNS TABLE(aluno_id uuid,nome text,pontos integer,venceu boolean,meu boolean) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
IF auth.uid() IS NULL OR NOT (EXISTS(SELECT 1 FROM public.perfis p WHERE p.id=auth.uid() AND p.aprovado AND p.bloqueado_em IS NULL) OR private.has_role(auth.uid(),'adm'::public.app_role) OR private.has_role(auth.uid(),'professor'::public.app_role)) THEN RAISE EXCEPTION 'Entre na conta para ver o ranking.'; END IF;
RETURN QUERY SELECT a.id,a.nome,r.pontos,r.venceu,r.user_id=auth.uid() FROM public.gosmao_recordes r JOIN public.alunos a ON a.id=r.aluno_id JOIN public.perfis p ON p.id=r.user_id AND p.aprovado AND p.bloqueado_em IS NULL ORDER BY r.pontos DESC,r.atualizado_em,a.id LIMIT 50;
END $$;
REVOKE ALL ON FUNCTION public.gosmao_iniciar(uuid),public.gosmao_finalizar(uuid,integer,integer,integer,boolean),public.gosmao_ranking() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.gosmao_iniciar(uuid),public.gosmao_finalizar(uuid,integer,integer,integer,boolean),public.gosmao_ranking() TO authenticated,service_role;