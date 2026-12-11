import { useEffect, useMemo, useState } from "react";
import { MessageCircle, PhoneCall } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useSidebarControl } from "@/components/SidebarContext";

export type AlunoEmergencia = { id: string; nome: string; telefone_emergencia: string | null };

function telefoneValido(valor: string) {
  const digitos = valor.replace(/\D+/g, "");
  return digitos.length >= 10 && digitos.length <= 13;
}

export function TelefoneEmergencia({
  uid,
  alunos,
  enabled,
  onSalvo,
  onAvisoChange,
}: {
  uid: string;
  alunos: AlunoEmergencia[];
  enabled: boolean;
  onSalvo: () => void;
  onAvisoChange?: (aberto: boolean) => void;
}) {
  const { setForcarRecolhida } = useSidebarControl();
  const pendentes = useMemo(() => alunos.filter((a) => !a.telefone_emergencia?.trim()), [alunos]);
  const [aberto, setAberto] = useState(false);
  const [dispensado, setDispensado] = useState(false);
  const [alunoId, setAlunoId] = useState("");
  const [telefone, setTelefone] = useState("");
  const [todos, setTodos] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const chavePendentes = pendentes.map((a) => a.id).join("|");

  useEffect(() => {
    if (enabled && pendentes.length > 0 && !dispensado) {
      setAlunoId((atual) => atual || pendentes[0]?.id || "");
      setAberto(true);
    }
    if (pendentes.length === 0) setAberto(false);
    // A chave reabre somente quando surge outro aluno sem contato.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, chavePendentes, dispensado]);

  useEffect(() => {
    onAvisoChange?.(aberto);
    setForcarRecolhida(aberto);
    return () => {
      onAvisoChange?.(false);
      setForcarRecolhida(false);
    };
  }, [aberto, onAvisoChange, setForcarRecolhida]);

  function editar(aluno: AlunoEmergencia) {
    setAlunoId(aluno.id);
    setTelefone(aluno.telefone_emergencia ?? "");
    setTodos(false);
    setDispensado(false);
    setAberto(true);
  }

  function fechar() {
    setDispensado(true);
    setAberto(false);
  }

  async function salvar() {
    if (!telefoneValido(telefone)) {
      toast.error("Digite um telefone com DDD.");
      return;
    }
    const ids = todos ? alunos.map((a) => a.id) : [alunoId || pendentes[0]?.id || ""];
    if (!ids[0]) return;
    setSalvando(true);
    const { error } = await supabase
      .from("alunos")
      .update({ telefone_emergencia: telefone.replace(/\D+/g, "") })
      .in("id", ids)
      .eq("user_id", uid);
    setSalvando(false);
    if (error) {
      toast.error("Não foi possível salvar o telefone. Tente novamente.");
      return;
    }
    toast.success("Telefone de emergência salvo no cadastro!");
    setDispensado(false);
    setAberto(false);
    setTelefone("");
    onSalvo();
  }

  if (alunos.length === 0) return null;

  return (
    <>
      <section className="rounded-md border border-border bg-card/50 p-4">
        <h2 className="flex items-center gap-2 font-display text-base tracking-tight">
          <PhoneCall className="size-4 text-primary" /> TELEFONE DE EMERGÊNCIA
        </h2>
        <ul className="mt-2 space-y-2">
          {alunos.map((aluno) => (
            <li key={aluno.id} className="flex items-center justify-between gap-3 text-xs">
              <span className="min-w-0">
                <span className="block truncate font-semibold">{aluno.nome}</span>
                <span className="text-muted-foreground">{aluno.telefone_emergencia || "Ainda não informado"}</span>
              </span>
              <button type="button" onClick={() => editar(aluno)} className="shrink-0 rounded-md border border-border px-2 py-1 font-display text-[10px] text-primary">
                {aluno.telefone_emergencia ? "EDITAR" : "ADICIONAR"}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <Dialog open={aberto} onOpenChange={(valor) => (valor ? setAberto(true) : fechar())}>
        <DialogContent className="z-[70] max-h-[85dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto border-primary/50">
          <DialogHeader>
            <PhoneCall className="mb-2 size-8 text-primary" />
            <DialogTitle className="font-display text-2xl">Telefone de emergência</DialogTitle>
            <DialogDescription>
              Informe o número de outro responsável para recados e avisos, caso não consigamos falar com você.
            </DialogDescription>
          </DialogHeader>

          <label className="block text-sm">
            <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Aluno</span>
            <select
              value={alunoId || pendentes[0]?.id || alunos[0]?.id || ""}
              onChange={(e) => {
                setAlunoId(e.target.value);
                setTelefone(alunos.find((a) => a.id === e.target.value)?.telefone_emergencia ?? "");
                setTodos(false);
              }}
              disabled={todos}
              className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 disabled:opacity-60"
            >
              {alunos.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
            </select>
          </label>

          <label className="block text-sm">
            <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Telefone com DDD</span>
            <input
              type="tel"
              inputMode="tel"
              autoFocus
              value={telefone}
              onChange={(e) => setTelefone(e.target.value)}
              placeholder="(35) 99999-9999"
              maxLength={20}
              className="mt-1 w-full rounded-md border border-border bg-background px-3 py-3 outline-none focus:border-primary"
            />
          </label>

          {alunos.length > 1 && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={todos} onChange={(e) => setTodos(e.target.checked)} className="size-4 accent-[hsl(var(--primary))]" />
              Usar este número para todos os meus alunos
            </label>
          )}

          <Button disabled={salvando} onClick={() => void salvar()} className="min-h-11">
            <MessageCircle className="size-4" /> {salvando ? "SALVANDO…" : "SALVAR TELEFONE"}
          </Button>
          <button type="button" onClick={fechar} className="w-full rounded-md border border-border px-4 py-2 font-display text-xs text-muted-foreground">
            AGORA NÃO — LEMBRAR NO PRÓXIMO LOGIN
          </button>
        </DialogContent>
      </Dialog>
    </>
  );
}
