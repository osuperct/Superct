ALTER TABLE public.mensalidades
  ADD COLUMN ausente boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.mensalidade_marcar_ausencia(
  _aluno_id uuid,
  _referencia date,
  _ausente boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
declare
  v_user_id uuid;
  v_consecutivas boolean;
  v_bloqueado boolean;
begin
  if not (
    private.has_role(auth.uid(), 'professor'::app_role)
    or private.has_role(auth.uid(), 'adm'::app_role)
  ) then
    return jsonb_build_object('ok', false, 'erro', 'Acesso restrito à administração.');
  end if;

  if _referencia is null or _referencia <> date_trunc('month', _referencia)::date then
    return jsonb_build_object('ok', false, 'erro', 'Referência mensal inválida.');
  end if;

  select a.user_id
    into v_user_id
    from public.alunos a
   where a.id = _aluno_id;

  if not found then
    return jsonb_build_object('ok', false, 'erro', 'Aluno não encontrado.');
  end if;

  if not private.eh_conta_familia(v_user_id) then
    return jsonb_build_object('ok', false, 'erro', 'Aluno inválido.');
  end if;

  if _ausente and exists (
    select 1
      from public.mensalidades m
     where m.aluno_id = _aluno_id
       and m.referencia = _referencia
       and m.pago
  ) then
    return jsonb_build_object('ok', false, 'erro', 'Esta mensalidade já está paga e não pode ser marcada como ausente.');
  end if;

  if _ausente then
    insert into public.mensalidades (
      aluno_id,
      user_id,
      referencia,
      ativo,
      valor,
      pago,
      pago_em,
      forma,
      ausente
    )
    values (_aluno_id, v_user_id, _referencia, true, null, false, null, null, true)
    on conflict (aluno_id, referencia) do update
      set ausente = true,
          pago = false,
          pago_em = null,
          forma = null,
          updated_at = now();
  else
    update public.mensalidades
       set ausente = false,
           updated_at = now()
     where aluno_id = _aluno_id
       and referencia = _referencia;
  end if;

  select exists (
    select 1
      from public.mensalidades m
      join public.mensalidades seguinte
        on seguinte.aluno_id = m.aluno_id
       and seguinte.referencia = (m.referencia + interval '1 month')::date
     where m.aluno_id = _aluno_id
       and m.ausente
       and seguinte.ausente
       and (m.referencia = _referencia or seguinte.referencia = _referencia)
  ) into v_consecutivas;

  if v_consecutivas then
    update public.perfis
       set aprovado = false,
           aprovado_em = null,
           bloqueado_em = coalesce(bloqueado_em, now()),
           updated_at = now()
     where id = v_user_id;
  end if;

  select p.bloqueado_em is not null
    into v_bloqueado
    from public.perfis p
   where p.id = v_user_id;

  return jsonb_build_object(
    'ok', true,
    'bloqueado', coalesce(v_bloqueado, false),
    'consecutivas', v_consecutivas
  );
end;
$function$;

REVOKE EXECUTE ON FUNCTION public.mensalidade_marcar_ausencia(uuid, date, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.mensalidade_marcar_ausencia(uuid, date, boolean) TO authenticated, service_role;
