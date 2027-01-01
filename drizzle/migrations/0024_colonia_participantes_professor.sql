CREATE OR REPLACE FUNCTION public.colonia_participantes()
RETURNS TABLE(id uuid, nome_crianca text, nome_responsavel text, telefone text, dias date[])
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.nome_crianca, p.nome_responsavel, p.telefone, p.dias
  FROM public.colonia_pedidos p
  WHERE p.status = 'confirmado'
    AND (private.has_role(auth.uid(), 'professor'::public.app_role)
      OR private.has_role(auth.uid(), 'adm'::public.app_role))
  ORDER BY p.nome_crianca, p.id;
$$;

REVOKE ALL ON FUNCTION public.colonia_participantes() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.colonia_participantes() TO authenticated, service_role;