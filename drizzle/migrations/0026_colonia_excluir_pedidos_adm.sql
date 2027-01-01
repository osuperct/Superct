GRANT DELETE ON public.colonia_pedidos TO authenticated;

CREATE POLICY colonia_adm_delete ON public.colonia_pedidos
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'adm'::public.app_role));