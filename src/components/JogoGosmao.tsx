import { useEffect, useRef, useState } from 'react';
import { Link, useHydrated } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Gamepad2, Maximize, Trophy, X } from 'lucide-react';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { contaGosmaoQuery, finalizarGosmao, iniciarGosmao, mensagemGosmao, rankingGosmaoQuery } from '@/lib/gosmao';
import capa from '@/assets/gosmao-capa-gosmao.webp.asset.json';
import { assetUrl } from '@/lib/assetUrl';

export default function JogoGosmao() {
  const hidratado = useHydrated();
  const qc = useQueryClient();
  const conta = useQuery({ ...contaGosmaoQuery, enabled: hidratado });
  const [aluno, setAluno] = useState('');
  const [aberto, setAberto] = useState(false);
  const [rankingAberto, setRankingAberto] = useState(false);
  const [aviso, setAviso] = useState('');
  const iframe = useRef<HTMLIFrameElement>(null);
  const partidas = useRef(new Map<string, Promise<string>>());
  const recebidos = useRef(new Set<string>());
  const alunoAtual = conta.data?.alunos.find(a => a.id === aluno)?.id ?? conta.data?.alunos[0]?.id;
  const participa = !!(conta.data?.aprovado && alunoAtual);
  const ranking = useQuery({ ...rankingGosmaoQuery, enabled: rankingAberto && !!conta.data?.userId });
  const registrar = useMutation({
    mutationFn: async ({ partida, resultado }: { partida: Promise<string>; resultado: NonNullable<ReturnType<typeof mensagemGosmao>> }) => {
      if (resultado.type !== 'gosmao:resultado') throw new Error('Resultado inválido.');
      return finalizarGosmao(await partida, resultado);
    },
    onSuccess: (pontos) => {
      setAviso(`Resultado registrado: ${pontos} pontos. O ranking guarda sua melhor pontuação.`);
      void qc.invalidateQueries({ queryKey: ['gosmao-ranking'] });
      toast.success('Resultado do Gosmão registrado!');
    },
    onError: () => {
      setAviso('Não foi possível registrar o resultado. Verifique sua conexão e sua conta.');
      toast.error('Não foi possível registrar o resultado do Gosmão.');
    },
  });

  useEffect(() => {
    if (!aberto) return;
    function receber(evento: MessageEvent) {
      const mensagem = mensagemGosmao(evento.data, evento.origin, window.location.origin, evento.source === iframe.current?.contentWindow);
      if (!mensagem || !participa || !alunoAtual) return;
      if (mensagem.type === 'gosmao:inicio') {
        if (partidas.current.has(mensagem.run)) return;
        const partida = iniciarGosmao(alunoAtual);
        partidas.current.set(mensagem.run, partida);
        setAviso('Partida valendo para o ranking. Boa sorte!');
        void partida.catch(() => setAviso('O jogo está aberto, mas não foi possível iniciar o registro no ranking.'));
      } else {
        const partida = partidas.current.get(mensagem.run);
        if (!partida || recebidos.current.has(mensagem.run)) return;
        recebidos.current.add(mensagem.run);
        setAviso('Registrando resultado…');
        registrar.mutate({ partida, resultado: mensagem });
      }
    }
    window.addEventListener('message', receber);
    return () => window.removeEventListener('message', receber);
  }, [aberto, participa, alunoAtual, registrar.mutate]);

  function telaCheia() {
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      void document.documentElement.requestFullscreen().catch(() => {
        // The edge-to-edge dialog remains usable where native fullscreen is unavailable.
      });
    }
  }
  function abrir() {
    partidas.current.clear(); recebidos.current.clear();
    setAviso(participa ? 'Escolha seu herói. O resultado será registrado ao terminar a partida.' : 'Modo livre: entre com a conta do aluno para participar do ranking.');
    telaCheia(); setAberto(true);
  }
  function mudarAberto(valor: boolean) {
    setAberto(valor);
    if (!valor && document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  }

  return <section className="my-6 overflow-hidden rounded-2xl border border-primary/40 bg-card" aria-label="Jogo do Gosmão">
    <img src={assetUrl(capa)} alt="Gosmão perseguindo Kal-El e Miah no circuito do Super CT" width={1536} height={1024} loading="lazy" className="aspect-[3/2] w-full object-cover" />
    <div className="space-y-3 p-4 sm:p-5">
      <h2 className="font-display text-2xl text-primary">JOGO DO GOSMÃO</h2>
      <p className="text-sm text-muted-foreground">Escolha Kal-El ou Miah, fuja do Gosmão e dê um banho nele! Jogue em tela cheia, pelo toque, teclado ou controle compatível.</p>
      {conta.isPending && <p className="text-sm text-muted-foreground">Verificando sua conta…</p>}
      {conta.isError && <p role="alert" className="text-sm text-destructive">Não foi possível consultar sua conta. <button type="button" onClick={() => void conta.refetch()} className="underline">Tentar novamente</button></p>}
      {conta.data?.aprovado && conta.data.alunos.length > 0 && <div className="space-y-2">
        <p className="text-sm">Aluno no ranking:</p>
        <div className="flex flex-wrap gap-2">{conta.data.alunos.map(a => <button key={a.id} type="button" aria-pressed={a.id === alunoAtual} onClick={() => setAluno(a.id)} className={`rounded-lg border px-3 py-2 text-sm ${a.id === alunoAtual ? 'border-primary bg-primary text-primary-foreground' : 'border-border'}`}>{a.nome}</button>)}</div>
        <p className="text-xs text-muted-foreground">Cada aluno tem seu próprio recorde. Só a melhor pontuação entra no ranking.</p>
      </div>}
      {!conta.isPending && !participa && <p className="text-sm text-muted-foreground">Você pode jogar livremente. Para entrar no ranking, <Link to="/conta" className="text-primary underline">entre com a conta do responsável</Link> e tenha um aluno em uma conta aprovada.</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!hidratado || conta.isPending} onClick={abrir} className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-3 font-display text-primary-foreground disabled:opacity-50"><Gamepad2 className="size-5" /> JOGAR GOSMÃO</button>
        <button type="button" onClick={() => setRankingAberto(true)} className="inline-flex items-center gap-2 rounded-lg border border-primary/40 px-4 py-3 font-display text-primary"><Trophy className="size-5" /> RANKING DO GOSMÃO</button>
      </div>
    </div>
    <Dialog open={aberto} onOpenChange={mudarAberto}>
      <DialogContent showCloseButton={false} className="fixed inset-0 z-[100] flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 p-0 sm:rounded-none" style={{ left: 0, top: 0, transform: 'none' }}>
        <div className="flex min-h-12 shrink-0 items-center gap-2 border-b border-border px-3 py-1">
          <DialogTitle className="min-w-0 flex-1 truncate font-display text-sm text-primary">JOGO DO GOSMÃO</DialogTitle>
          <button type="button" onClick={telaCheia} aria-label="Ativar tela cheia do Gosmão" className="rounded-lg p-2 text-primary"><Maximize className="size-5" /></button>
          <button type="button" onClick={() => mudarAberto(false)} aria-label="Fechar jogo do Gosmão" className="rounded-lg p-2"><X className="size-5" /></button>
        </div>
        <DialogDescription className="sr-only">Jogo do Gosmão em tela cheia. Use o botão Fechar jogo do Gosmão para voltar.</DialogDescription>
        <iframe ref={iframe} title="Jogo do Gosmão — Super CT" src="/jogos/gosmao/index.html" allow="fullscreen; gamepad; autoplay" allowFullScreen className="min-h-0 w-full flex-1 border-0" />
        <p role="status" className="shrink-0 border-t border-border px-3 py-1 text-xs text-muted-foreground">{aviso}</p>
      </DialogContent>
    </Dialog>
    <Dialog open={rankingAberto} onOpenChange={setRankingAberto}>
      <DialogContent showCloseButton={false} className="z-[100] max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl">
        <div className="flex items-center gap-2"><DialogTitle className="flex-1 font-display text-primary">RANKING DO GOSMÃO</DialogTitle><button type="button" onClick={() => setRankingAberto(false)} aria-label="Fechar ranking do Gosmão" className="p-2"><X className="size-5" /></button></div>
        <DialogDescription>Melhores pontuações dos alunos no Jogo do Gosmão. Este ranking é separado do Heróis em ação.</DialogDescription>
        {!conta.data?.userId ? <p className="text-sm"><Link to="/conta" className="text-primary underline">Entre na conta</Link> para ver o ranking dos alunos.</p> : <>
          {ranking.isPending && <p>Carregando ranking…</p>}
          {ranking.isError && <p role="alert">Não foi possível carregar o ranking. Sua conta precisa estar aprovada. <button type="button" onClick={() => void ranking.refetch()} className="underline">Tentar novamente</button></p>}
          {ranking.data?.length === 0 && <p>Nenhuma partida registrada ainda. Seja o primeiro!</p>}
          <ol className="space-y-2">{ranking.data?.map((r, i) => <li key={r.aluno_id} className={`flex items-center gap-3 rounded-lg border p-3 ${r.meu ? 'border-primary bg-primary/10' : 'border-border'}`}><span className="font-display text-primary">{i + 1}º</span><span className="min-w-0 flex-1 break-words text-sm">{r.nome}{r.meu && <span className="ml-1 text-xs text-primary">(seu aluno)</span>}</span><span className="shrink-0 text-right"><strong className="text-primary">{r.pontos} pts</strong>{r.venceu && <span className="block text-xs text-muted-foreground">Deu banho no Gosmão!</span>}</span></li>)}</ol>
        </>}
      </DialogContent>
    </Dialog>
  </section>;
}