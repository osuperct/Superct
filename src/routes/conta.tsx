import { ResumoResponsavel } from "@/components/ResumoResponsavel";
import { BannerColonia } from "@/components/BannerColonia";
import { TelefoneEmergencia } from "@/components/TelefoneEmergencia";
import type { ResumoMensalidade } from "@/components/MensalidadeResponsavel";
import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import type { Session } from "@supabase/supabase-js";
import { BellRing, CircleDollarSign, ClipboardCheck, Eye, EyeOff, GraduationCap, Handshake, Mail, Paperclip, Send, ShieldCheck, Upload } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { entrarComCpfOuEmail, pedirNovaSenha } from "@/lib/auth.functions";
import { apenasDigitos, cpfValido, formatarCpf } from "@/lib/cpf";

import { AvaliacaoResponsavel } from "@/components/AvaliacaoResponsavel";
import { RecessoResponsavel } from "@/components/RecessoResponsavel";
import { RenovacaoResponsavel } from "@/components/RenovacaoResponsavel";
import { avaliacaoPodeNotificar } from "@/lib/recesso";
import { AvisosResponsavel } from "@/components/AvisosResponsavel";
import { PresencaResponsavel } from "@/components/PresencaResponsavel";
import { MensalidadeResponsavel } from "@/components/MensalidadeResponsavel";
import { ParceirosResponsavel } from "@/components/ParceirosResponsavel";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

const BUCKET = "documentos-alunos";

const TERMO_IMAGEM =
  "Autorizo, de forma gratuita e por prazo indeterminado, o uso da imagem e da voz do(a) aluno(a) em fotos e vídeos captados nas atividades do Super CT, para divulgação nas redes sociais e materiais de comunicação do Super CT, sem qualquer ônus ou contrapartida financeira.";

export const Route = createFileRoute("/conta")({
  head: () => ({
    meta: [
      { title: "Área do Responsável — Super CT" },
      {
        name: "description",
        content:
          "Entre ou cadastre-se na área do responsável do Super CT para anexar documentos do aluno e preencher contrato e ficha online.",
      },
      { property: "og:title", content: "Área do Responsável — Super CT" },
      {
        property: "og:description",
        content: "Cadastro do responsável, documentos do aluno e formulários online do Super CT.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ContaPage,
});

type Aluno = { id: string; nome: string; idade: number | null; matricula: string | null; telefone_emergencia: string | null };
type Documento = {
  id: string;
  tipo: string;
  nome_arquivo: string;
  caminho: string;
  created_at: string;
  aluno_id: string | null;
  enviado_por_professor: boolean;
  liberado: boolean;
};

const DESCRICAO_DOC: Record<string, string> = {
  contrato: "Contrato de prestação de serviço assinado",
  ficha: "Ficha de anamnese e PAR-Q assinada",
  documento: "Documento pessoal (RG / certidão)",
  outro: "Outro documento",
};

function ContaPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setCarregando(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {!carregando && !session && <BannerColonia />}
      <div className="pl-16">
      <main className="mx-auto max-w-screen-md px-5 py-10">
        <Link to="/" className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
          ← Voltar
        </Link>
        <h1 className="mt-3 font-display text-3xl tracking-tighter">
          ÁREA DO <span className="text-primary">RESPONSÁVEL</span>
        </h1>
        {session && <Saudacao session={session} />}

        {carregando ? (
          <p className="mt-6 text-sm text-muted-foreground">Carregando…</p>
        ) : session ? (
          <Painel session={session} />
        ) : (
          <Autenticacao />
        )}
      </main>
      </div>
    </div>
  );
}

/* ------------------------------- LOGIN / CADASTRO ------------------------------- */

function Autenticacao() {
  const [modo, setModo] = useState<"entrar" | "cadastrar">("entrar");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [cpf, setCpf] = useState("");
  const [endereco, setEndereco] = useState("");
  const [alunoNome, setAlunoNome] = useState("");
  const [alunoIdade, setAlunoIdade] = useState("");
  const [extras, setExtras] = useState<{ nome: string; idade: string }[]>([]);
  const [aceite, setAceite] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [credenciais, setCredenciais] = useState<{ email: string; senha: string } | null>(null);
  const entrar = useServerFn(entrarComCpfOuEmail);
  const pedirSenha = useServerFn(pedirNovaSenha);
  const checarCpf = async (valor: string) => {
    const { data, error } = await supabase.rpc("cpf_disponivel", { _cpf: valor });
    if (error) return true; // não bloqueia o cadastro se a checagem falhar
    return data !== false;
  };
  const [recuperando, setRecuperando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setAviso(null);
    try {
      if (modo === "entrar") {
        const identificador = email.trim();
        if (identificador.includes("@")) {
          const { error } = await supabase.auth.signInWithPassword({
            email: identificador.toLowerCase(),
            password: senha,
          });
          if (error) {
            setAviso("E-mail ou senha incorretos.");
            return;
          }
        } else {
          const r = await entrar({ data: { identificador, senha } });
          if (!r.ok) {
            setAviso(r.erro);
            return;
          }
          const { error } = await supabase.auth.setSession({
            access_token: r.access_token,
            refresh_token: r.refresh_token,
          });
          if (error) throw error;
        }
        toast.success("Bem-vindo de volta!");
      } else {
        const faltando = [
          [nome, "Nome do responsável"],
          [email, "E-mail"],
          [telefone, "Telefone / WhatsApp"],
          [cpf, "CPF do responsável"],
          [endereco, "Endereço completo"],
          [alunoNome, "Nome do aluno"],
          [senha, "Senha"],
        ].filter(([v]) => !String(v).trim()).map(([, l]) => l);
        if (faltando.length > 0) {
          setAviso(`Preencha todos os campos obrigatórios: ${faltando.join(", ")}.`);
          return;
        }
        if (!email.trim().includes("@")) {
          setAviso("Confira o e-mail informado: ele não parece válido.");
          return;
        }
        if (!aceite) {
          setAviso("É preciso aceitar o termo de uso de imagem para concluir o cadastro.");
          return;
        }
        if (!cpfValido(cpf)) {
          setAviso("Confira o CPF do responsável: os números não formam um CPF válido.");
          return;
        }
        const livre = await checarCpf(cpf);
        if (!livre) {
          setAviso("Este CPF já tem uma conta no Super CT. Entre com o CPF ou peça uma nova senha.");
          return;
        }
        const emailConta = email.trim().toLowerCase();
        const { data, error } = await supabase.auth.signUp({
          email: emailConta,
          password: senha,
          options: {
            emailRedirectTo: `${window.location.origin}/conta`,
            data: {
              nome_responsavel: nome.trim(),
              telefone: telefone.trim(),
              cpf: apenasDigitos(cpf),
              endereco: endereco.trim(),
              aluno_nome: alunoNome.trim(),
              aluno_idade: alunoIdade,
              alunos_extras: extras
                .filter((x) => x.nome.trim())
                .map((x) => ({ nome: x.nome.trim(), idade: x.idade })),
              aceite_imagem: aceite,
            },
          },
        });
        if (error) throw error;
        sessionStorage.setItem("superct_acesso", JSON.stringify({ email: emailConta, senha }));
        setCredenciais({ email: emailConta, senha });
        if (!data.session) {
          setAviso(
            "Cadastro criado! Confirme seu e-mail pelo link que enviamos. Depois o Professor Tio Victor confirma seus dados pelo WhatsApp e libera o acesso.",
          );
        } else {
          toast.success("Cadastro concluído!");
        }
      }
    } catch (err) {
      setAviso(err instanceof Error ? err.message : "Não foi possível concluir.");
    } finally {
      setOcupado(false);
    }
  }

  async function esqueciSenha() {
    const alvo = email.trim();
    if (!alvo) {
      setAviso("Digite seu CPF ou e-mail acima para receber o link de nova senha.");
      return;
    }
    setRecuperando(true);
    setAviso(null);
    const redirectTo = `${window.location.origin}/reset-password`;
    if (alvo.includes("@")) {
      // Envio direto pelo navegador: não depende da configuração do servidor.
      const { error } = await supabase.auth.resetPasswordForEmail(alvo.toLowerCase(), { redirectTo });
      setRecuperando(false);
      if (error) {
        setAviso("Não foi possível enviar o link agora. Tente de novo em alguns minutos.");
        return;
      }
    } else {
      try {
        const r = await pedirSenha({ data: { identificador: alvo, redirectTo } });
        setRecuperando(false);
        if (!r.ok) {
          setAviso(r.erro);
          return;
        }
      } catch {
        setRecuperando(false);
        setAviso("Não conseguimos enviar pelo CPF agora. Digite seu e-mail no lugar do CPF e toque de novo em esqueci a senha.");
        return;
      }
    }
    setAviso(
      "Se existir uma conta com esse CPF ou e-mail, enviamos um link para criar uma nova senha. Confira sua caixa de entrada e o spam.",
    );
    toast.success("Link de nova senha enviado!");
  }

  const textoAcesso = credenciais
    ? `SUPER CT — Professor Tio Victor\nSeus dados de acesso à Área do Responsável:\nE-mail: ${credenciais.email}\nSenha: ${credenciais.senha}\nEntre em: ${window.location.origin}/conta`
    : "";

  if (credenciais) {
    return (
      <div className="mt-6 space-y-4">
        <div className="rounded-lg border border-primary/60 bg-card/60 p-4">
          <h2 className="font-display text-lg tracking-tight text-primary">GUARDE SEU ACESSO</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Salve estes dados agora — é com eles que você entra na sua área e vê os documentos do aluno.
          </p>
          <dl className="mt-3 space-y-2 font-mono text-xs">
            <div className="rounded-md border border-border bg-background/60 p-2">
              <dt className="text-[9px] uppercase tracking-widest text-muted-foreground">E-mail</dt>
              <dd className="break-all text-foreground">{credenciais.email}</dd>
            </div>
            <div className="rounded-md border border-border bg-background/60 p-2">
              <dt className="text-[9px] uppercase tracking-widest text-muted-foreground">Senha</dt>
              <dd className="break-all text-foreground">{credenciais.senha}</dd>
            </div>
          </dl>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard
                  .writeText(textoAcesso)
                  .then(() => toast.success("Dados de acesso copiados!"))
                  .catch(() => toast.error("Copie manualmente os dados acima."));
              }}
              className="rounded-md bg-primary px-3 py-2 font-display text-xs tracking-tight text-primary-foreground"
            >
              COPIAR DADOS
            </button>
            <a
              href={`mailto:${credenciais.email}?subject=${encodeURIComponent("Seu acesso — Super CT")}&body=${encodeURIComponent(textoAcesso)}`}
              className="rounded-md border border-primary px-3 py-2 text-center font-display text-xs tracking-tight text-primary"
            >
              ENVIAR PRO MEU E-MAIL
            </a>
          </div>
        </div>
        {aviso && <p className="text-xs text-primary">{aviso}</p>}
        <button
          type="button"
          onClick={() => setCredenciais(null)}
          className="w-full rounded-md border border-border px-4 py-2 font-display text-xs tracking-tight text-muted-foreground"
        >
          JÁ GUARDEI, CONTINUAR
        </button>
      </div>
    );
  }

  return (
    <div className="mt-6">
      <div className="flex gap-2">
        {(["entrar", "cadastrar"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setModo(m)}
            className={`flex-1 rounded-md px-3 py-2 font-display text-sm tracking-tight ${
              modo === m ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground"
            }`}
          >
            {m === "entrar" ? "ENTRAR" : "CRIAR CONTA"}
          </button>
        ))}
      </div>

      <form onSubmit={enviar} className="mt-5 space-y-3">
        {modo === "cadastrar" && (
          <>
            <Campo label="Nome do responsável" value={nome} onChange={setNome} required maxLength={120} />
            <Campo
              label="Telefone / WhatsApp"
              value={telefone}
              onChange={setTelefone}
              required
              maxLength={20}
              type="tel"
            />
            <Campo
              label="CPF do responsável"
              value={cpf}
              onChange={(v) => setCpf(formatarCpf(v))}
              required
              maxLength={14}
              inputMode="numeric"
            />
            <Campo
              label="Endereço completo"
              value={endereco}
              onChange={setEndereco}
              required
              maxLength={200}
            />
            <Campo label="Nome do aluno" value={alunoNome} onChange={setAlunoNome} required maxLength={120} />

            <Campo label="Idade do aluno" value={alunoIdade} onChange={setAlunoIdade} required type="number" />
            {extras.map((x, i) => (
              <div key={i} className="space-y-2 rounded-xl border border-border p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">Criança {i + 2}</span>
                  <button
                    type="button"
                    className="text-xs text-destructive underline"
                    onClick={() => setExtras((l) => l.filter((_, j) => j !== i))}
                  >
                    Remover
                  </button>
                </div>
                <Campo
                  label="Nome do aluno"
                  value={x.nome}
                  onChange={(v) => setExtras((l) => l.map((e, j) => (j === i ? { ...e, nome: v } : e)))}
                  maxLength={120}
                />
                <Campo
                  label="Idade do aluno"
                  value={x.idade}
                  onChange={(v) => setExtras((l) => l.map((e, j) => (j === i ? { ...e, idade: v } : e)))}
                  type="number"
                />
              </div>
            ))}
            {extras.length < 5 && (
              <button
                type="button"
                onClick={() => setExtras((l) => [...l, { nome: "", idade: "" }])}
                className="w-full rounded-xl border border-dashed border-primary px-3 py-2 text-sm font-bold text-primary"
              >
                + ADICIONAR OUTRA CRIANÇA
              </button>
            )}
          </>
        )}
        <Campo
          label={modo === "entrar" ? "CPF ou e-mail" : "E-mail"}
          value={email}
          onChange={setEmail}
          required
          type={modo === "entrar" ? "text" : "email"}
          maxLength={255}
        />
        <Campo label="Senha" value={senha} onChange={setSenha} required type="password" maxLength={72} />

        {modo === "cadastrar" && (
          <label className="flex gap-3 rounded-md border border-border bg-card/50 p-3 text-xs leading-relaxed">
            <input
              type="checkbox"
              checked={aceite}
              onChange={(e) => setAceite(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-[hsl(var(--primary))]"
            />
            <span>
              <strong className="text-primary">Termo de uso de imagem *</strong> {TERMO_IMAGEM}
            </span>
          </label>
        )}

        {aviso && <p className="text-xs text-primary">{aviso}</p>}

        <button
          type="submit"
          disabled={ocupado}
          className="w-full rounded-md bg-primary px-4 py-3 font-display tracking-tight text-primary-foreground disabled:opacity-60"
        >
          {ocupado ? "AGUARDE…" : modo === "entrar" ? "ENTRAR" : "CRIAR CONTA"}
        </button>

        {modo === "entrar" && (
          <Link
            to="/adm"
            className="flex w-full items-center justify-center gap-2 rounded-md border border-primary/60 bg-primary/5 px-3 py-2 font-display text-xs tracking-tight text-primary"
          >
            <ShieldCheck className="size-3.5" /> ÁREA ADM
          </Link>
        )}


        {modo === "entrar" && (
          <button
            type="button"
            onClick={() => void esqueciSenha()}
            disabled={recuperando}
            className="w-full font-mono text-[10px] uppercase tracking-widest text-muted-foreground underline decoration-primary/60 disabled:opacity-60"
          >
            {recuperando ? "Enviando…" : "Esqueci minha senha"}
          </button>
        )}


      </form>
    </div>
  );
}


function Campo({
  label,
  value,
  onChange,
  type = "text",
  required,
  maxLength,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  maxLength?: number;
  inputMode?: "numeric" | "text" | "tel" | "email";
}) {
  const [visivel, setVisivel] = useState(false);
  const ehSenha = type === "password";
  return (
    <label className="block">
      <span className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
        {label}
        {required && <span className="ml-0.5 text-primary">*</span>}
      </span>
      <span className="relative mt-1 block">
        <input
          type={ehSenha && visivel ? "text" : type}
          inputMode={inputMode}
          value={value}
          required={required}
          maxLength={maxLength}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary ${
            ehSenha ? "pr-11" : ""
          }`}
        />
        {ehSenha && (
          <button
            type="button"
            onClick={() => setVisivel((v) => !v)}
            aria-label={visivel ? "Esconder senha" : "Mostrar senha"}
            className="absolute right-1 top-1/2 -translate-y-1/2 rounded-md p-2 text-muted-foreground hover:text-primary"
          >
            {visivel ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        )}
      </span>
    </label>
  );
}

/* ---------------------------------- PAINEL ---------------------------------- */

function LembreteAcesso({ emailLogado }: { emailLogado: string | null | undefined }) {
  const [dados, setDados] = useState<{ email: string; senha: string } | null>(null);

  useEffect(() => {
    const bruto = sessionStorage.getItem("superct_acesso");
    if (!bruto) return;
    try {
      const lido = JSON.parse(bruto) as { email: string; senha: string };
      // Mostra o lembrete apenas para o dono da conta criada — evita exibir
      // dados de um responsável no login do professor/adm no mesmo aparelho.
      if (emailLogado && lido.email.trim().toLowerCase() !== emailLogado.trim().toLowerCase()) {
        sessionStorage.removeItem("superct_acesso");
        return;
      }
      setDados(lido);
    } catch {
      sessionStorage.removeItem("superct_acesso");
    }
  }, [emailLogado]);

  if (!dados) return null;

  const texto = `SUPER CT — Professor Tio Victor\nSeus dados de acesso à Área do Responsável:\nE-mail: ${dados.email}\nSenha: ${dados.senha}\nEntre em: ${window.location.origin}/conta`;

  function guardei() {
    sessionStorage.removeItem("superct_acesso");
    setDados(null);
  }

  return (
    <div className="mb-4 rounded-lg border border-primary/60 bg-card/60 p-4">
      <h2 className="font-display text-lg tracking-tight text-primary">GUARDE SEU ACESSO</h2>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Salve estes dados agora — é com eles que você entra na sua área e vê os documentos do aluno.
      </p>
      <dl className="mt-3 space-y-2 font-mono text-xs">
        <div className="rounded-md border border-border bg-background/60 p-2">
          <dt className="text-[9px] uppercase tracking-widest text-muted-foreground">E-mail</dt>
          <dd className="break-all text-foreground">{dados.email}</dd>
        </div>
        <div className="rounded-md border border-border bg-background/60 p-2">
          <dt className="text-[9px] uppercase tracking-widest text-muted-foreground">Senha</dt>
          <dd className="break-all text-foreground">{dados.senha}</dd>
        </div>
      </dl>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard
              .writeText(texto)
              .then(() => toast.success("Dados de acesso copiados!"))
              .catch(() => toast.error("Copie manualmente os dados acima."));
          }}
          className="rounded-md bg-primary px-3 py-2 font-display text-xs tracking-tight text-primary-foreground"
        >
          COPIAR DADOS
        </button>
        <a
          href={`mailto:${dados.email}?subject=${encodeURIComponent("Seu acesso — Super CT")}&body=${encodeURIComponent(texto)}`}
          className="rounded-md border border-primary px-3 py-2 text-center font-display text-xs tracking-tight text-primary"
        >
          ENVIAR PRO MEU E-MAIL
        </a>
      </div>
      <button
        type="button"
        onClick={guardei}
        className="mt-2 w-full rounded-md border border-border px-4 py-2 font-display text-xs tracking-tight text-muted-foreground"
      >
        JÁ GUARDEI
      </button>
    </div>
  );
}

function primeiroNome(nome?: string | null) {
  if (!nome) return "";
  return nome.trim().split(" ")[0] ?? nome;
}

function Saudacao({ session }: { session: Session }) {
  const [nome, setNome] = useState<string>("");

  useEffect(() => {
    const meta = session.user.user_metadata;
    const nomeMeta = typeof meta?.["nome_responsavel"] === "string" ? meta["nome_responsavel"] : "";
    if (nomeMeta) {
      setNome(primeiroNome(nomeMeta));
      return;
    }
    let ativo = true;
    void supabase
      .from("perfis")
      .select("nome_responsavel")
      .eq("id", session.user.id)
      .single()
      .then(({ data }) => {
        if (ativo && data?.nome_responsavel) setNome(primeiroNome(data.nome_responsavel));
      });
    return () => {
      ativo = false;
    };
  }, [session]);

  if (!nome) return null;

  return (
    <p className="mt-1 font-body text-sm text-muted-foreground">
      Olá, <span className="font-semibold text-foreground">{nome}</span>!
    </p>
  );
}

function Painel({ session }: { session: Session }) {
  const uid = session.user.id;
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [documentos, setDocumentos] = useState<Documento[]>([]);
  const [tipoDoc, setTipoDoc] = useState("contrato");
  const [alunoDoc, setAlunoDoc] = useState("");
  const [enviandoArquivo, setEnviandoArquivo] = useState(false);
  const inputArquivo = useRef<HTMLInputElement>(null);
  const [mostrarDocs, setMostrarDocs] = useState(false);
  const [topicosAbertos, setTopicosAbertos] = useState<string[]>([]);
  const [avisosNaoLidos, setAvisosNaoLidos] = useState(0);
  const [mensalidadeAtrasada, setMensalidadeAtrasada] = useState(false);
  const [resumoMens, setResumoMens] = useState<ResumoMensalidade[]>([]);
  const [documentosNovos, setDocumentosNovos] = useState(0);
  const [avisoFechado, setAvisoFechado] = useState(false);
  const [estadoRecesso, setEstadoRecesso] = useState<{ uid: string; bloqueado: boolean } | null>(null);
  const [estadoRenovacao, setEstadoRenovacao] = useState<"desativado" | "livre" | "pendente">("desativado");
  const [avisoEmergenciaAberto, setAvisoEmergenciaAberto] = useState(false);
  const atualizarBloqueioRecesso = useCallback((bloqueado: boolean) => {
    setEstadoRecesso({ uid, bloqueado });
  }, [uid]);

  const [entregues, setEntregues] = useState<{ tipo: string; aluno_id: string | null }[]>([]);
  const [docsCarregados, setDocsCarregados] = useState(false);

  const recarregar = useCallback(async () => {
    const [{ data: a }, { data: d }, { data: todos }, { data: fichas }] = await Promise.all([
      supabase.from("alunos").select("id, nome, idade, matricula, telefone_emergencia").eq("user_id", uid).order("created_at"),
      supabase
        .from("documentos")
        .select("id, tipo, nome_arquivo, caminho, created_at, aluno_id, enviado_por_professor, liberado")
        .eq("user_id", uid)
        .eq("oculto_responsavel", false)
        .order("created_at", { ascending: false }),
      supabase.from("documentos").select("tipo, aluno_id").eq("user_id", uid),
      supabase.from("fichas").select("tipo, aluno_id").eq("user_id", uid),
    ]);
    setAlunos((a ?? []) as Aluno[]);
    setDocumentos((d ?? []) as Documento[]);
    setEntregues([
      ...((todos ?? []) as { tipo: string; aluno_id: string | null }[]),
      ...((fichas ?? []) as { tipo: string; aluno_id: string | null }[]),
    ]);
    setDocsCarregados(true);
  }, [uid]);


  const [ehProfessor, setEhProfessor] = useState(false);
  const [ehAdm, setEhAdm] = useState(false);
  const [papeisUid, setPapeisUid] = useState<string | null>(null);
  const [aprovado, setAprovado] = useState<boolean | null>(null);
  const [docsFisicos, setDocsFisicos] = useState(false);
  const [bloqueado, setBloqueado] = useState(false);

  useEffect(() => {
    let ativo = true;
    void supabase
      .from("perfis")
      .select("aprovado, documentos_fisicos, bloqueado_em")
      .eq("id", uid)
      .maybeSingle()
      .then(({ data }) => {
        if (ativo) {
          setAprovado(data ? Boolean(data.aprovado) : false);
          setDocsFisicos(Boolean(data?.documentos_fisicos));
          setBloqueado(Boolean(data?.bloqueado_em));
        }
      });
    return () => {
      ativo = false;
    };
  }, [uid]);

  useEffect(() => {
    void recarregar();
  }, [recarregar]);

  useEffect(() => {
    if (!docsCarregados) return;
    const chave = `documentos-vistos-${uid}`;
    if (window.localStorage.getItem(chave) === null) {
      window.localStorage.setItem(chave, JSON.stringify(documentos.filter((d) => d.liberado).map((d) => d.id)));
      return;
    }
    let vistos: string[] = [];
    try {
      vistos = JSON.parse(window.localStorage.getItem(chave) ?? "[]") as string[];
    } catch {
      vistos = [];
    }
    setDocumentosNovos(
      documentos.filter((d) => d.enviado_por_professor && d.liberado && !vistos.includes(d.id)).length,
    );
  }, [docsCarregados, documentos, uid]);

  function alterarTopicos(valores: string[]) {
    setTopicosAbertos(valores);
    if (valores.includes("documentos")) {
      setMostrarDocs(true);
      window.localStorage.setItem(`documentos-vistos-${uid}`, JSON.stringify(documentos.filter((d) => d.liberado).map((d) => d.id)));
      setDocumentosNovos(0);
    }
  }

  useEffect(() => {
    let ativo = true;
    void supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", uid)
      .then(({ data }) => {
        if (ativo) {
          setEhProfessor((data ?? []).some((p) => p.role === "professor"));
          setEhAdm((data ?? []).some((p) => p.role === "adm"));
          setPapeisUid(uid);
        }
      });
    return () => {
      ativo = false;
    };
  }, [uid]);





  async function anexar(arquivo: File) {
    if (arquivo.size > 20 * 1024 * 1024) {
      toast.error("Arquivo muito grande (máximo 20 MB).");
      return;
    }
    const destino = alunoDoc || alunos[0]?.id || "";
    if (!destino) {
      toast.error("Preencha primeiro o contrato do aluno para poder anexar documentos dele.");
      return;
    }
    setEnviandoArquivo(true);
    const limpo = arquivo.name.replace(/[^\w.\-]+/g, "_");
    const caminho = `${uid}/${Date.now()}-${limpo}`;
    const { error } = await supabase.storage.from(BUCKET).upload(caminho, arquivo);
    if (error) {
      setEnviandoArquivo(false);
      toast.error("Falha ao enviar o arquivo.");
      return;
    }
    await supabase.from("documentos").insert({
      user_id: uid,
      tipo: tipoDoc,
      aluno_id: destino,
      nome_arquivo: arquivo.name,
      caminho,
    });
    setEnviandoArquivo(false);
    if (inputArquivo.current) inputArquivo.current.value = "";
    toast.success("Documento anexado!");
    void recarregar();
  }

  async function abrir(doc: Documento) {
    if (!doc.liberado) {
      toast.info("Documento aguardando liberação do professor. Assim que ele conferir, você poderá ver e baixar.");
      return;
    }
    const { data } = await supabase.storage.from(BUCKET).createSignedUrl(doc.caminho, 60);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank", "noopener");
    else toast.error("Não foi possível abrir o arquivo.");
  }


  if (aprovado === false && !ehProfessor && !ehAdm) {
    return (
      <div className="mt-6 space-y-4">
        {bloqueado ? (
          <div className="rounded-lg border border-destructive/50 bg-destructive/5 p-4">
            <h2 className="font-display text-lg tracking-tight text-destructive">CADASTRO INATIVO</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Seu acesso à área do responsável está desativado no momento. Se você quiser voltar a treinar com a
              gente, fale com o Professor Tio Victor pelo WhatsApp para reativar seu cadastro.
            </p>
            <a
              href="https://wa.me/5535988223596?text=Ol%C3%A1%2C%20meu%20cadastro%20no%20site%20do%20Super%20CT%20est%C3%A1%20inativo%20e%20gostaria%20de%20reativar%20o%20acesso."
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-block rounded-md bg-primary px-4 py-3 font-display text-sm tracking-tight text-primary-foreground"
            >
              FALAR NO WHATSAPP (35) 98822-3596
            </a>
          </div>
        ) : (
          <div className="rounded-lg border border-primary/50 bg-primary/5 p-4">
            <h2 className="font-display text-lg tracking-tight text-primary">CADASTRO EM ANÁLISE</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Recebemos seu cadastro! O Professor Tio Victor vai confirmar seus dados pelo WhatsApp e liberar o
              acesso à sua área. Isso costuma ser rápido — depois é só entrar novamente com o mesmo e-mail e senha.
            </p>
            <a
              href="https://wa.me/5535988223596?text=Ol%C3%A1%2C%20fiz%20meu%20cadastro%20no%20site%20do%20Super%20CT%20e%20gostaria%20de%20liberar%20o%20acesso."
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-block rounded-md bg-primary px-4 py-3 font-display text-sm tracking-tight text-primary-foreground"
            >
              FALAR NO WHATSAPP (35) 98822-3596
            </a>
          </div>
        )}
        <div className="rounded-md border border-border bg-card/50 p-3">
          <p className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">Conectado como</p>
          <p className="text-sm">{session.user.email}</p>
        </div>
        <button
          type="button"
          onClick={() => void supabase.auth.signOut()}
          className="w-full rounded-md border border-border px-4 py-2 font-display text-xs tracking-tight text-muted-foreground"
        >
          SAIR
        </button>
      </div>
    );
  }

  const temContrato = entregues.some((e) => e.tipo === "contrato");
  const temFicha = entregues.some((e) => e.tipo === "ficha");
  const mostrarAvisoInicial =
    docsCarregados &&
    aprovado === true &&
    !docsFisicos &&
    !ehProfessor &&
    !ehAdm &&
    (!temContrato || !temFicha) &&
    !avisoFechado;

  return (
    <div className="mt-6">
      {mostrarAvisoInicial && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-background/70 p-4 backdrop-blur-md">
          <div className="animate-pulse-slow w-full max-w-sm rounded-xl border-2 border-primary bg-card p-5 text-center shadow-2xl">
            <p className="font-mono text-[10px] uppercase tracking-widest text-primary">Acesso liberado</p>
            <h2 className="mt-2 font-display text-xl tracking-tight text-foreground">
              FALTAM SEUS DOCUMENTOS!
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {!temContrato
                ? "Preencha o contrato do aluno e, em seguida, a ficha de saúde (PAR-Q)."
                : "Falta só um passo: preencher a ficha de saúde (PAR-Q) do aluno."}
            </p>
            <Link
              to="/documento/$tipo"
              params={{ tipo: !temContrato ? "contrato" : "ficha" }}
              onClick={() => setAvisoFechado(true)}
              className="mt-4 flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 font-display text-sm tracking-tight text-primary-foreground"
            >
              {!temContrato ? "PREENCHER O CONTRATO AGORA" : "PREENCHER A FICHA / PAR-Q"}{" "}
              <Send className="size-4 shrink-0" />
            </Link>
            <button
              type="button"
              onClick={() => setAvisoFechado(true)}
              className="mt-3 w-full rounded-md border border-border px-4 py-2 font-display text-xs tracking-tight text-muted-foreground"
            >
              FAZER DEPOIS
            </button>
          </div>
        </div>
      )}
      <LembreteAcesso emailLogado={session.user.email} />
      <RecessoResponsavel uid={uid} enabled={aprovado === true && !bloqueado && !mostrarAvisoInicial && papeisUid === uid && !ehProfessor && !ehAdm} onConfirmado={() => void recarregar()} onBloqueioChange={atualizarBloqueioRecesso} />
      <RenovacaoResponsavel uid={uid} enabled={aprovado === true && !bloqueado && !mostrarAvisoInicial && papeisUid === uid && !ehProfessor && !ehAdm && estadoRecesso?.uid === uid && !estadoRecesso.bloqueado} onConfirmado={() => void recarregar()} onEstadoChange={setEstadoRenovacao} />
      <TelefoneEmergencia
        uid={uid}
        alunos={alunos}
        enabled={aprovado === true && !bloqueado && !mostrarAvisoInicial && papeisUid === uid && !ehProfessor && !ehAdm && estadoRecesso?.uid === uid && !estadoRecesso.bloqueado && estadoRenovacao === "livre"}
        onSalvo={() => void recarregar()}
        onAvisoChange={setAvisoEmergenciaAberto}
      />

      <Accordion type="multiple" value={topicosAbertos} onValueChange={alterarTopicos} className="mt-4 space-y-2">
        <div className="rounded-md border border-border bg-card/50 px-4 py-3">
          <p className="flex items-center gap-2 font-display text-base tracking-tight"><Mail className="size-4 shrink-0 text-primary" /> CONECTADO COMO</p>
          <p className="mt-1 break-all text-sm">{session.user.email}</p>
          {ehProfessor && <Link to="/professor" className="mt-3 flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 font-display text-sm text-primary-foreground"><GraduationCap className="size-4" /> ÁREA DO PROFESSOR</Link>}
          {ehAdm && <Link to="/adm" className="mt-2 flex items-center justify-center gap-2 rounded-md border border-primary/60 bg-primary/5 px-4 py-3 font-display text-sm text-primary"><ShieldCheck className="size-4" /> ÁREA ADM</Link>}
        </div>

        {!ehProfessor && !ehAdm && <ResumoResponsavel uid={uid} mensalidades={resumoMens} avisosNaoLidos={avisosNaoLidos} />}

        <AccordionItem value="avisos" className="rounded-md border border-border bg-card/50 px-4">
          <AccordionTrigger className="font-display text-base tracking-tight hover:no-underline">
            <span className="flex min-w-0 items-center gap-2"><BellRing className="size-4 shrink-0 text-primary" /> QUADRO DE AVISOS {avisosNaoLidos > 0 && <span className="animate-blink-pin rounded-full bg-primary px-2 py-0.5 font-mono text-[9px] text-primary-foreground motion-reduce:animate-none">{avisosNaoLidos}</span>}</span>
          </AccordionTrigger>
          <AccordionContent forceMount className="data-[state=closed]:hidden"><AvisosResponsavel uid={uid} compacto onNaoLidos={setAvisosNaoLidos} /></AccordionContent>
        </AccordionItem>

        <AccordionItem value="mensalidade" className={`rounded-md border bg-card/50 px-4 ${mensalidadeAtrasada ? "border-accent-red/60" : "border-border"}`}>
          <AccordionTrigger className={`font-display text-base tracking-tight hover:no-underline ${mensalidadeAtrasada ? "animate-urgent-blink text-accent-red motion-reduce:animate-none" : ""}`}>
            <span className="flex min-w-0 items-center gap-2"><CircleDollarSign className="size-4 shrink-0 text-primary" /> MENSALIDADE {mensalidadeAtrasada && <span aria-label="Mensalidade em atraso">!</span>}</span>
          </AccordionTrigger>
          <AccordionContent forceMount className="data-[state=closed]:hidden"><MensalidadeResponsavel uid={uid} alunos={alunos} compacto onAtraso={setMensalidadeAtrasada} onResumo={setResumoMens} /></AccordionContent>
        </AccordionItem>

        <AccordionItem value="frequencia" className="rounded-md border border-border bg-card/50 px-4">
          <AccordionTrigger className="font-display text-base tracking-tight hover:no-underline">
            <span className="flex min-w-0 items-center gap-2"><ClipboardCheck className="size-4 shrink-0 text-primary" /> FREQUÊNCIA — LISTA DE CHAMADA</span>
          </AccordionTrigger>
          <AccordionContent><PresencaResponsavel uid={uid} alunos={alunos} compacto /></AccordionContent>
        </AccordionItem>

        <AccordionItem value="documentos" className={`rounded-md border bg-card/50 px-4 ${documentosNovos > 0 ? "border-primary/60" : "border-border"}`}>
          <AccordionTrigger className={`font-display text-base tracking-tight hover:no-underline ${documentosNovos > 0 ? "animate-blink-pin motion-reduce:animate-none" : ""}`}>
            <span className="flex min-w-0 items-center gap-2"><Paperclip className="size-4 shrink-0 text-primary" /> DOCUMENTOS DO ALUNO {documentosNovos > 0 && <span className="rounded-full bg-primary px-2 py-0.5 font-mono text-[9px] text-primary-foreground">{documentosNovos} NOVO{documentosNovos > 1 ? "S" : ""}</span>}</span>
          </AccordionTrigger>
          <AccordionContent>
        <section>

          <div className="flex items-start justify-between gap-2">
            <h2 className="font-display text-sm tracking-tight">{documentos.length} {documentos.length === 1 ? "ARQUIVO" : "ARQUIVOS"}</h2>
            {documentos.length > 0 && (
              <button
                type="button"
                onClick={() => setMostrarDocs(!mostrarDocs)}
                className="flex shrink-0 items-center gap-1 rounded-md border border-border px-2 py-1 font-mono text-[9px] uppercase text-muted-foreground"
              >
                {mostrarDocs ? "OCULTAR" : "VER ARQUIVOS"}
              </button>
            )}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Todo documento passa pela conferência do professor: depois que ele liberar, o arquivo fica salvo aqui
            na matrícula do aluno para ver e baixar sempre que quiser. Anexe aqui o contrato de prestação de
            serviço e a ficha do aluno preenchidos à mão e escaneados
            (foto ou PDF). Escolha de qual aluno é o documento — ele aparece junto do nome dele na lista de
            alunos.
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <select
              value={alunoDoc || alunos[0]?.id || ""}
              onChange={(e) => setAlunoDoc(e.target.value)}
              className="rounded-md border border-border bg-background px-3 py-2 text-sm"
            >
              {alunos.length === 0 && <option value="">Nenhum aluno com contrato preenchido</option>}
              {alunos.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome}
                </option>
              ))}
            </select>
            <select
              value={tipoDoc}
              onChange={(e) => setTipoDoc(e.target.value)}
              className="rounded-md border border-border bg-background px-3 py-2 text-sm"
            >
              <option value="contrato">Contrato de prestação de serviço</option>
              <option value="ficha">Ficha do aluno</option>
              <option value="documento">Documento / RG / certidão</option>
              <option value="outro">Outro</option>
            </select>
            <input
              ref={inputArquivo}
              type="file"
              accept="image/*,application/pdf"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void anexar(f);
              }}
              className="hidden"
              id="anexo"
            />
            <label
              htmlFor="anexo"
              className="flex cursor-pointer items-center gap-2 rounded-md bg-primary px-4 py-2 font-display text-sm text-primary-foreground"
            >
              <Upload className="size-4" /> {enviandoArquivo ? "ENVIANDO…" : "ANEXAR"}
            </label>
          </div>

          {mostrarDocs && (
            <ul className="mt-4 space-y-2">
              {documentos.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-2 rounded-md border border-border p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm">{d.nome_arquivo}</p>
                    <p className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
                      {DESCRICAO_DOC[d.tipo] ?? "Documento"} •{" "}
                      {alunos.find((a) => a.id === d.aluno_id)?.nome ?? "sem aluno"} •{" "}
                      {new Date(d.created_at).toLocaleDateString("pt-BR")}
                      {d.liberado ? " • conferido" : " • aguardando liberação"}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    {d.liberado && (
                      <button
                        type="button"
                        onClick={() => abrir(d)}
                        className="rounded-md border border-border px-2 py-1 font-mono text-[9px] uppercase"
                      >
                        Ver
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {!mostrarDocs && documentos.length > 0 && (
            <p className="mt-4 text-xs text-muted-foreground">Clique em “VER ARQUIVOS” para ver a lista completa.</p>
          )}
          {documentos.length === 0 && (
            <p className="mt-4 text-sm text-muted-foreground">Nenhum documento anexado ainda.</p>
          )}
          <Link to="/documento/$tipo" params={{ tipo: "contrato" }} className="mt-3 flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 font-display text-sm text-primary-foreground">PREENCHER CONTRATO <Send className="size-4" /></Link>
          <Link to="/documento/$tipo" params={{ tipo: "ficha" }} className="mt-2 flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 font-display text-sm text-primary-foreground">PREENCHER FICHA PAR-Q <Send className="size-4" /></Link>
        </section>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="parceiros" className="rounded-md border border-border bg-card/50 px-4">
          <AccordionTrigger className="font-display text-base hover:no-underline">
            <span className="flex min-w-0 items-center gap-2"><Handshake className="size-4 shrink-0 text-primary" /> PARCEIROS DO CT</span>
          </AccordionTrigger>
          <AccordionContent><ParceirosResponsavel /></AccordionContent>
        </AccordionItem>
      </Accordion>

      <AvaliacaoResponsavel uid={uid} alunos={alunos} avisoHabilitado={avaliacaoPodeNotificar(aprovado !== null, mostrarAvisoInicial || avisoEmergenciaAberto, estadoRecesso?.uid !== uid || estadoRecesso.bloqueado || estadoRenovacao !== "livre")} />

    </div>
  );
}
