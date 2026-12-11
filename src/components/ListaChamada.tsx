import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ClipboardCheck, MessageCircle, Search, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { MESES } from "@/lib/feriados";
import { diasDeAula, hojeDia, isoDia, type Presenca } from "@/lib/presenca";
import { faltasDaSemana, limitesSemana } from "@/lib/faltas";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useSidebarControl } from "./SidebarContext";

type AlunoChamada = { id: string; nome: string; user_id: string; matricula: string | null; telefone_emergencia?: string | null };

function whatsApp(telefone: string, aluno: string, faltas: number) {
  let numero = telefone.replace(/\D+/g, "");
  if (numero.length === 10 || numero.length === 11) numero = `55${numero}`;
  const texto = `Olá! Aqui é do Super CT. ${aluno} tem ${faltas} faltas nesta semana. Gostaríamos de saber se está tudo bem e se podemos ajudar.`;
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}

export function ListaChamada({
  alunos,
  professorId,
  telefones = {},
}: {
  alunos: AlunoChamada[];
  professorId: string;
  telefones?: Record<string, string>;
}) {
  const agora = new Date();
  const [ano, setAno] = useState(agora.getFullYear());
  const [mes, setMes] = useState(agora.getMonth() + 1);
  const [marcadas, setMarcadas] = useState<Set<string>>(new Set());
  const [presencasSemana, setPresencasSemana] = useState<{ aluno_id: string; dia: string }[]>([]);
  const [salvando, setSalvando] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState(false);
  const [hojeAberto, setHojeAberto] = useState(false);
  const { setForcarRecolhida } = useSidebarControl();

  const dias = useMemo(() => diasDeAula(ano, mes), [ano, mes]);
  const hoje = hojeDia();

  const alunosOrdenados = useMemo(
    () =>
      [...alunos]
        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }))
        .filter((a) => a.nome.toLowerCase().includes(busca.trim().toLowerCase())),
    [alunos, busca],
  );

  const carregar = useCallback(async () => {
    const inicio = isoDia(ano, mes, 1);
    const fim = isoDia(ano, mes, new Date(ano, mes, 0).getDate());
    const { data } = await supabase
      .from("presencas")
      .select("id, aluno_id, user_id, dia")
      .gte("dia", inicio)
      .lte("dia", fim);
    setMarcadas(new Set(((data ?? []) as Presenca[]).map((p) => `${p.aluno_id}|${p.dia}`)));
  }, [ano, mes]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  useEffect(() => {
    const { inicio, fim } = limitesSemana();
    void supabase
      .from("presencas")
      .select("aluno_id, dia")
      .gte("dia", inicio)
      .lte("dia", fim)
      .then(({ data }) => setPresencasSemana((data ?? []) as { aluno_id: string; dia: string }[]));
  }, []);

  const alertasFaltas = useMemo(
    () => faltasDaSemana(alunos.map((a) => a.id), presencasSemana),
    [alunos, presencasSemana],
  );

  useEffect(() => {
    setForcarRecolhida(aberto || hojeAberto);
    return () => {
      setForcarRecolhida(false);
    };
  }, [aberto, hojeAberto, setForcarRecolhida]);

  function abrirHoje() {
    const d = new Date();
    setAno(d.getFullYear());
    setMes(d.getMonth() + 1);
    setBusca("");
    setHojeAberto(true);
  }
  const presentesHoje = alunos.filter((a) => marcadas.has(`${a.id}|${hoje}`)).length;

  function mudarMes(passo: number) {
    const d = new Date(ano, mes - 1 + passo, 1);
    setAno(d.getFullYear());
    setMes(d.getMonth() + 1);
  }

  async function alternar(aluno: AlunoChamada, dia: string) {
    const chave = `${aluno.id}|${dia}`;
    if (salvando) return;
    setSalvando(chave);
    const jaTem = marcadas.has(chave);
    if (jaTem) {
      const { error } = await supabase.from("presencas").delete().eq("aluno_id", aluno.id).eq("dia", dia);
      if (error) toast.error("Não foi possível desmarcar a presença.");
      else
        setMarcadas((s) => {
          const n = new Set(s);
          n.delete(chave);
          return n;
        });
      if (!error) setPresencasSemana((lista) => lista.filter((p) => !(p.aluno_id === aluno.id && p.dia === dia)));
    } else {
      const { error } = await supabase.from("presencas").insert({
        aluno_id: aluno.id,
        user_id: aluno.user_id,
        dia,
        professor_id: professorId,
      });
      if (error) toast.error("Não foi possível marcar a presença.");
      else {
        setMarcadas((s) => new Set(s).add(chave));
        setPresencasSemana((lista) => [...lista.filter((p) => !(p.aluno_id === aluno.id && p.dia === dia)), { aluno_id: aluno.id, dia }]);
      }
    }
    setSalvando(null);
  }

  return (
    <section className="rounded-lg border border-border bg-card/40 p-4">
      <h2 className="flex items-center gap-2 font-display text-lg tracking-tight">
        <ClipboardCheck className="size-4 text-primary" /> LISTA DE CHAMADA
      </h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Alunos ativos do mês, de segunda a sexta. Toque no dia para marcar presença (fica azul). Dia sem
        toque conta como falta. Feriados aparecem em laranja.
      </p>

      {alertasFaltas.length > 0 && (
        <div role="alert" className="mt-3 rounded-lg border border-accent-red/60 bg-accent-red/5 p-3">
          <h3 className="flex items-center gap-2 font-display text-sm text-accent-red">
            <TriangleAlert className="size-4 shrink-0" /> MAIS DE 3 FALTAS NESTA SEMANA
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">Entre em contato com a família para entender o motivo das faltas.</p>
          <ul className="mt-2 space-y-2">
            {alertasFaltas.map((alerta) => {
              const aluno = alunos.find((a) => a.id === alerta.alunoId);
              if (!aluno) return null;
              const principal = telefones[aluno.user_id] ?? "";
              const emergencia = aluno.telefone_emergencia ?? "";
              return (
                <li key={alerta.alunoId} className="rounded-md border border-border bg-background/60 p-2">
                  <p className="text-sm font-semibold">{aluno.nome} <span className="text-accent-red">— {alerta.faltas} faltas</span></p>
                  <p className="mt-0.5 font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
                    {alerta.dias.map((d) => d.split("-").reverse().slice(0, 2).join("/")).join(", ")}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {principal && <a href={whatsApp(principal, aluno.nome, alerta.faltas)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md bg-primary px-2 py-1 font-display text-[10px] text-primary-foreground"><MessageCircle className="size-3" /> FALAR COM RESPONSÁVEL</a>}
                    {emergencia && <a href={whatsApp(emergencia, aluno.nome, alerta.faltas)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-md border border-primary px-2 py-1 font-display text-[10px] text-primary"><MessageCircle className="size-3" /> CONTATO DE EMERGÊNCIA</a>}
                    {!principal && !emergencia && <span className="text-[10px] text-muted-foreground">Nenhum telefone cadastrado.</span>}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => mudarMes(-1)}
          aria-label="Mês anterior"
          className="rounded-md border border-border p-1.5 text-muted-foreground"
        >
          <ChevronLeft className="size-4" />
        </button>
        <p className="font-display text-sm tracking-tight text-primary">
          {MESES[mes - 1]} {ano}
        </p>
        <button
          type="button"
          onClick={() => mudarMes(1)}
          aria-label="Próximo mês"
          className="rounded-md border border-border p-1.5 text-muted-foreground"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>

      <button
        type="button"
        onClick={abrirHoje}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 font-display text-sm tracking-tight text-primary-foreground"
      >
        <ClipboardCheck className="size-4" /> CHAMADA DE HOJE
      </button>

      <Dialog open={hojeAberto} onOpenChange={setHojeAberto}>
        <DialogContent className="flex max-h-[90vh] flex-col overflow-hidden">
          <DialogHeader>
            <DialogTitle>CHAMADA DE HOJE — {hoje.split("-").reverse().join("/")}</DialogTitle>
          </DialogHeader>
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            Toque no nome para marcar presença • {presentesHoje} presente{presentesHoje === 1 ? "" : "s"}
          </p>
          <Input type="text" placeholder="Buscar aluno..." value={busca} onChange={(e) => setBusca(e.target.value)} className="text-sm" />
          <ul className="flex-1 space-y-1.5 overflow-y-auto pr-1">
            {alunosOrdenados.map((a) => {
              const presente = marcadas.has(`${a.id}|${hoje}`);
              return (
                <li key={a.id}>
                  <button
                    type="button"
                    onClick={() => void alternar(a, hoje)}
                    aria-pressed={presente}
                    className={`flex w-full items-center justify-between gap-2 rounded-md border px-3 py-3 text-left text-sm transition-colors ${
                      presente ? "border-secondary bg-secondary text-secondary-foreground" : "border-border bg-background/40"
                    }`}
                  >
                    <span className="truncate">{a.nome}</span>
                    <span className="shrink-0 font-display text-xs">{presente ? "PRESENTE ✓" : "—"}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </DialogContent>
      </Dialog>

      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogTrigger asChild>
          <button
            type="button"
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-md border border-border bg-background px-3 py-2 font-mono text-xs uppercase tracking-widest text-muted-foreground hover:border-primary hover:text-primary"
          >
            <ClipboardCheck className="size-3" />
            ABRIR LISTA COMPLETA ({alunosOrdenados.length})
          </button>
        </DialogTrigger>

        <DialogContent className="flex h-[92vh] max-h-[900px] w-[96vw] max-w-4xl flex-col overflow-hidden border-border bg-card p-0 sm:h-[85vh]">
          <DialogHeader className="shrink-0 border-b border-border px-4 pb-3 pt-4 text-left">
            <DialogTitle className="flex items-center gap-2 font-display text-lg tracking-tight">
              <ClipboardCheck className="size-4 text-primary" /> LISTA DE CHAMADA — {MESES[mes - 1]} {ano}
            </DialogTitle>
          </DialogHeader>

          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => mudarMes(-1)}
                aria-label="Mês anterior"
                className="rounded-md border border-border p-1.5 text-muted-foreground"
              >
                <ChevronLeft className="size-4" />
              </button>
              <p className="min-w-[120px] text-center font-display text-sm tracking-tight text-primary">
                {MESES[mes - 1]} {ano}
              </p>
              <button
                type="button"
                onClick={() => mudarMes(1)}
                aria-label="Próximo mês"
                className="rounded-md border border-border p-1.5 text-muted-foreground"
              >
                <ChevronRight className="size-4" />
              </button>
            </div>
            <p className="hidden font-mono text-[10px] uppercase tracking-widest text-muted-foreground sm:block">
              {alunosOrdenados.length} aluno{alunosOrdenados.length > 1 ? "s" : ""}
            </p>
          </div>

          <div className="relative shrink-0 px-4 pt-3">
            <Search className="absolute left-6 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Buscar aluno por nome..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="pl-7 text-xs"
            />
          </div>

          <div className="flex-1 overflow-hidden px-4 pb-4 pt-3">
            {alunosOrdenados.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">Nenhum aluno ativo neste mês.</p>
            ) : (
              <div className="h-full overflow-auto rounded-md border border-border bg-background/40">
                <table className="w-max border-separate border-spacing-0 text-left">
                  <thead>
                    <tr>
                      <th className="sticky left-0 z-10 bg-card px-2 py-1 font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
                        Aluno
                      </th>
                      {dias.map((d) => (
                        <th
                          key={d.dia}
                          title={d.feriado ?? undefined}
                          className={`px-1 py-1 text-center font-mono text-[9px] ${
                            d.feriado ? "text-primary" : "text-muted-foreground"
                          }`}
                        >
                          <span className="block">{d.numero}</span>
                          <span className="block opacity-60">{d.semana}</span>
                        </th>
                      ))}
                      <th className="px-2 py-1 text-center font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
                        P/F
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {alunosOrdenados.map((a) => {
                      const presentes = dias.filter((d) => marcadas.has(`${a.id}|${d.dia}`)).length;
                      const uteis = dias.filter((d) => !d.feriado).length;
                      return (
                        <tr key={a.id}>
                          <th className="sticky left-0 z-10 max-w-[140px] truncate bg-card px-2 py-1 text-left text-xs font-medium">
                            {a.nome}
                          </th>
                          {dias.map((d) => {
                            const presente = marcadas.has(`${a.id}|${d.dia}`);
                            return (
                              <td key={d.dia} className="p-0.5">
                                <button
                                  type="button"
                                  onClick={() => void alternar(a, d.dia)}
                                  aria-label={`${a.nome} — dia ${d.numero}: ${presente ? "presente" : "falta"}`}
                                  className={`size-6 rounded border font-mono text-[9px] transition-colors ${
                                    presente
                                      ? "border-secondary bg-secondary text-secondary-foreground"
                                      : d.feriado
                                        ? "border-primary/60 text-primary/70"
                                        : "border-border text-muted-foreground"
                                  } ${d.dia === hoje ? "ring-1 ring-primary" : ""}`}
                                >
                                  {presente ? "P" : d.feriado ? "•" : ""}
                                </button>
                              </td>
                            );
                          })}
                          <td className="px-2 text-center font-mono text-[9px] text-muted-foreground">
                            {presentes}/{Math.max(uteis - presentes, 0)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <p className="shrink-0 border-t border-border px-4 py-2 font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
            Azul = presença • vazio = falta • laranja = feriado
          </p>
        </DialogContent>
      </Dialog>
    </section>
  );
}
