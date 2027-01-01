import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp, type LucideIcon } from "lucide-react";

type SecaoAppProps = {
  titulo: string;
  icone: LucideIcon;
  children: ReactNode;
  descricao?: string;
  aberto?: boolean;
  onAbertoChange?: (aberto: boolean) => void;
};

/** Cada bloco de edição da área APP abre somente quando o administrador pede. */
export function SecaoApp({ titulo, icone: Icone, children, descricao, aberto: controlado, onAbertoChange }: SecaoAppProps) {
  const [interno, setInterno] = useState(false);
  const aberto = controlado ?? interno;

  function alternar() {
    const proximo = !aberto;
    if (controlado === undefined) setInterno(proximo);
    onAbertoChange?.(proximo);
  }

  return (
    <section className="mt-4 rounded-md border border-border bg-background/40 p-3">
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 text-left"
        aria-expanded={aberto}
        onClick={alternar}
      >
        <span className="flex min-w-0 items-center gap-2 font-display text-sm tracking-tight">
          <Icone className="size-4 shrink-0 text-primary" />
          <span>{titulo}</span>
        </span>
        {aberto ? <ChevronUp className="size-5 shrink-0 text-primary" /> : <ChevronDown className="size-5 shrink-0 text-primary" />}
      </button>
      {aberto && descricao && <p className="mt-2 text-xs text-muted-foreground">{descricao}</p>}
      {aberto && <div className="mt-3">{children}</div>}
    </section>
  );
}
