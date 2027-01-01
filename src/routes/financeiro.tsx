import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CircleDollarSign } from "lucide-react";
import { ResumoFinanceiro } from "@/components/ResumoFinanceiro";

import { supabase } from "@/integrations/supabase/client";
import { Mensalidades } from "@/components/Mensalidades";
import type { Mensalidade } from "@/lib/mensalidade";
import { normalizarForma, planoDoContrato, type PlanoContrato } from "@/lib/planoContrato";

export const Route = createFileRoute("/financeiro")({
  head: () => ({
    meta: [
      { title: "Matrículas e Mensalidades — Super CT" },
      {
        name: "description",
        content:
          "Controle das matrículas ativas e inativas, mensalidades recebidas e projeção do próximo mês do Super CT.",
      },
      { property: "og:title", content: "Matrículas e Mensalidades — Super CT" },
      {
        property: "og:description",
        content: "Controle financeiro das matrículas e mensalidades do Super CT.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: () => (
    <Casca>
      <p className="text-sm text-muted-foreground">Não foi possível abrir a área financeira.</p>
    </Casca>
  ),
  component: FinanceiroPage,
});

type Alu = { id: string; nome: string; matricula: string | null; user_id: string };

/** Nome normalizado para detectar o mesmo aluno cadastrado por pais diferentes. */
function chaveNome(nome: string) {
  return nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function Casca({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background pl-16 text-foreground">
      <main className="mx-auto max-w-screen-md px-5 py-8">
        <Link to="/adm" className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          ← Área ADM
        </Link>
        <h1 className="mt-3 flex items-center gap-2 font-display text-2xl leading-tight tracking-tighter">
          <CircleDollarSign className="size-6 shrink-0 text-primary" />
          <span>
            MATRÍCULAS E <span className="text-primary">MENSALIDADES</span>
          </span>
        </h1>
        <div className="mt-6 space-y-6">{children}</div>
      </main>
    </div>
  );
}

function FinanceiroPage() {
  const [autorizado, setAutorizado] = useState<boolean | null>(null);
  const [alunos, setAlunos] = useState<Alu[]>([]);
  const [mensalidades, setMensalidades] = useState<Mensalidade[]>([]);
  const [planos, setPlanos] = useState<PlanoContrato[]>([]);
  const [responsaveis, setResponsaveis] = useState<Record<string, string>>({});
  const [telefones, setTelefones] = useState<Record<string, string>>({});

  const carregar = useCallback(async () => {
    const { data: papeis } = await supabase.from("user_roles").select("role");
    const ehProfessor = (papeis ?? []).some((p) => p.role === "professor");
    setAutorizado(ehProfessor);
    if (!ehProfessor) return;

    // Liga contratos assinados que ficaram sem aluno cadastrado.
    await supabase.rpc("vincular_alunos_dos_contratos");

    const [{ data: a }, { data: m }, { data: f }, { data: docs }, { data: perfis }] = await Promise.all([
      supabase.from("alunos").select("id, nome, matricula, user_id").order("nome"),
      supabase
        .from("mensalidades")
        .select("id, aluno_id, user_id, referencia, ativo, ausente, valor, pago, pago_em, forma"),
      supabase
        .from("fichas")
        .select("aluno_id, dados, created_at")
        .eq("tipo", "contrato")
        .order("created_at", { ascending: false }),
      supabase.from("documentos").select("aluno_id, tipo, liberado").eq("tipo", "contrato"),
      supabase.from("perfis").select("id, nome_responsavel, telefone, documentos_fisicos, bloqueado_em"),
    ]);
    setResponsaveis(
      Object.fromEntries((perfis ?? []).map((p) => [p.id, p.nome_responsavel ?? ""])),
    );
    setTelefones(
      Object.fromEntries((perfis ?? []).map((p) => [p.id, (p as { telefone?: string | null }).telefone ?? ""])),
    );

    // Remove duplicados: mesmo aluno cadastrado pelo pai e pela mãe vira um só,
    // dando preferência ao cadastro ativo (não bloqueado).
    const bloqueados = new Set(
      (perfis ?? []).filter((p) => p.bloqueado_em).map((p) => p.id as string),
    );
    const porNome = new Map<string, Alu>();
    for (const aluno of (a ?? []) as Alu[]) {
      const chave = chaveNome(aluno.nome);
      const atual = porNome.get(chave);
      if (!atual) {
        porNome.set(chave, aluno);
      } else if (bloqueados.has(atual.user_id) && !bloqueados.has(aluno.user_id)) {
        porNome.set(chave, aluno);
      }
    }
    // Cadastro bloqueado = inativo: não entra em matrículas, conferência nem projeção.
    const alunosUnicos = [...porNome.values()].filter((al) => !bloqueados.has(al.user_id));
    const mantidos = new Set(alunosUnicos.map((al) => al.id));

    setAlunos(alunosUnicos);
    setMensalidades(((m ?? []) as Mensalidade[]).filter((x) => mantidos.has(x.aluno_id)));

    // Alunos de contrato físico entram na lista mesmo sem documento digital conferido.
    const fisicos = new Set(
      (perfis ?? []).filter((p) => p.documentos_fisicos).map((p) => p.id as string),
    );
    const alunosFisicos = new Set(
      alunosUnicos.filter((al) => fisicos.has(al.user_id)).map((al) => al.id),
    );

    // Só entram na lista os alunos cujo contrato já foi conferido e liberado.
    const conferidos = new Set(
      (docs ?? []).filter((d) => d.liberado && d.aluno_id).map((d) => d.aluno_id as string),
    );
    const vistos = new Set<string>();
    const lista: PlanoContrato[] = [];
    for (const ficha of f ?? []) {
      const alunoId = ficha.aluno_id;
      if (!alunoId || vistos.has(alunoId) || !mantidos.has(alunoId)) continue;
      if (!conferidos.has(alunoId) && !alunosFisicos.has(alunoId)) continue;
      vistos.add(alunoId);
      const planoBase = planoDoContrato(alunoId, (ficha.dados ?? {}) as Record<string, unknown>);
      // Sem data de início no contrato, considera a data em que ele foi assinado.
      const plano = {
        ...planoBase,
        inicio: planoBase.inicio ?? (String(ficha.created_at ?? "").slice(0, 10) || null),
      };
      if (alunosFisicos.has(alunoId)) {
        // Contrato em papel: completa o que faltar no contrato com o lançado na mensalidade.
        const mensal = (m ?? []).find((x: Mensalidade) => x.aluno_id === alunoId);
        if (plano.valor === null) plano.valor = mensal?.valor ?? null;
        if (plano.forma === "Não informado") plano.forma = normalizarForma(String(mensal?.forma ?? ""));
        if (!plano.planoTexto) plano.planoTexto = "Contrato físico";
      }
      lista.push(plano);
    }

    // Contrato físico sem ficha registrada: usa o valor/forma lançados na mensalidade.


    for (const aluno of alunosUnicos) {
      if (vistos.has(aluno.id) || !fisicos.has(aluno.user_id)) continue;
      const mensal = (m ?? []).find((x: Mensalidade) => x.aluno_id === aluno.id);
      lista.push({
        alunoId: aluno.id,
        planoTexto: "Contrato físico",
        forma: normalizarForma(String(mensal?.forma ?? "")),
        valor: mensal?.valor ?? null,
        parcelas: 1,
        vencimento: null,
        inicio: null,
      });
    }
    setPlanos(lista);
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  if (autorizado === null)
    return (
      <Casca>
        <p className="text-sm text-muted-foreground">Carregando…</p>
      </Casca>
    );

  if (!autorizado)
    return (
      <Casca>
        <p className="text-sm text-muted-foreground">
          Esta área é exclusiva do professor. Entre com a conta do Super CT para acessar.
        </p>
        <Link
          to="/conta"
          className="inline-block rounded-md bg-primary px-4 py-2 font-display text-xs tracking-tight text-primary-foreground"
        >
          FAZER LOGIN
        </Link>
      </Casca>
    );

  return (
    <Casca>
      <ResumoFinanceiro
        alunos={alunos}
        mensalidades={mensalidades}
        planos={planos}
        responsaveis={responsaveis}
        telefones={telefones}
      />
      <Mensalidades
        alunos={alunos}
        mensalidades={mensalidades}
        planos={planos}
        responsaveis={responsaveis}
        recarregar={() => void carregar()}
      />
    </Casca>
  );
}
