import { getDataSourceInfo } from "@/lib/data/queries";

/**
 * Aviso fixo e visível em todas as páginas enquanto a fonte for o mock.
 * Os dados fictícios nunca aparecem sem este rótulo.
 */
export function DemoNotice() {
  const source = getDataSourceInfo();
  if (!source.isDemo) return null;
  return (
    <div className="border-b border-line bg-surface" data-testid="demo-notice">
      <p className="container-page flex flex-wrap items-center gap-x-3 gap-y-1 py-2 text-xs text-fg-muted">
        <span className="font-mono font-semibold uppercase tracking-wider text-accent">Dados de demonstração</span>
        <span>Jogadores e estatísticas são fictícios. A conexão com o jogo ainda não está ativa.</span>
      </p>
    </div>
  );
}
