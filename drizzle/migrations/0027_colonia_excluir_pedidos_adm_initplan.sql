DROP POLICY colonia_adm_delete ON public.colonia_pedidos;

CREATE POLICY colonia_adm_delete ON public.colonia_pedidos
  FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'adm'::public.app_role)));