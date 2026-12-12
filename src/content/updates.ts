// Atualizações publicadas no site.
// Conteúdo escrito a partir do histórico real de commits do repositório do jogo (ARIELLO24/Vectra).
// REVISÃO PENDENTE: o proprietário deve aprovar o texto antes do deploy público (docs/PROGRESS.md).
// Fonte "file" (padrão). Com VECTRA_CONTENT_SOURCE=supabase, as atualizações vêm da tabela `updates`
// (editadas no /admin) e este arquivo deixa de ser usado. Ver src/lib/content/updates.ts.

export const UPDATE_TAGS = ["Mapa", "Armas", "Sistema", "Temporada"] as const;
export type UpdateTag = (typeof UPDATE_TAGS)[number];

export interface Update {
  slug: string;
  title: string;
  date: string; // AAAA-MM-DD
  tag: UpdateTag;
  summary: string;
  body: string[];
  published: boolean;
}

const ALL_UPDATES: Update[] = [
  {
    slug: "mapa-estacao",
    title: "Novo mapa: Estação",
    date: "2026-12-11",
    tag: "Mapa",
    summary: "Um mapa novo para o modo Bomba, com iluminação, minimapa e trilha sonora próprios.",
    body: [
      "A Estação entra na rotação do modo Bomba. O mapa tem iluminação própria, minimapa e foto aérea na tela de carregamento.",
      "Também ganhou decais no estilo HQ, com grafites e marcas no chão, e uma faixa de música exclusiva.",
    ],
    published: true,
  },
  {
    slug: "revolver-e-dmr",
    title: "Revólver e DMR chegam ao arsenal",
    date: "2026-12-11",
    tag: "Armas",
    summary: "Duas armas novas, com loja, economia, sons, coleção e missões.",
    body: [
      "O Revólver chega como nova arma secundária comprável, e o DMR também entra no arsenal.",
      "As duas armas já estão na loja da rodada, na coleção e nas missões, e os bots também sabem usá-las.",
    ],
    published: true,
  },
  {
    slug: "missoes-diarias-e-semanais",
    title: "Mais missões diárias e semanais",
    date: "2026-12-10",
    tag: "Sistema",
    summary: "O banco de missões cresceu, e completar as três diárias agora dá bônus e conta sequência.",
    body: [
      "Agora são 19 missões diárias e 15 semanais possíveis, com objetivos por arma, rodadas por lado, granada de flash, dano e MVP.",
      "Completar as três missões do dia dá um bônus e soma na sequência de dias. Um dia de folga não quebra a sequência.",
    ],
    published: true,
  },
  {
    slug: "temporada-1-tempestade",
    title: "Temporada 1: Tempestade",
    date: "2026-11-30",
    tag: "Temporada",
    summary: "A primeira temporada do passe começa e vai até 1º de fevereiro de 2027.",
    body: [
      "A Temporada 1, Tempestade, tem 30 níveis de passe. Todo XP ganho em partidas também avança o passe.",
      "A temporada termina em 1º de fevereiro de 2027.",
    ],
    published: true,
  },
];

/** Só atualizações publicadas, da mais nova para a mais antiga (empate: slug, para ordem estável). */
export function getFileUpdates(): Update[] {
  return ALL_UPDATES.filter((u) => u.published).sort(
    (a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug),
  );
}
