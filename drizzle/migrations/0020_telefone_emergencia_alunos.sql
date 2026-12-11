ALTER TABLE public.alunos
  ADD COLUMN IF NOT EXISTS telefone_emergencia text;

COMMENT ON COLUMN public.alunos.telefone_emergencia IS 'Telefone de emergência ou de outro responsável para recados e avisos.';