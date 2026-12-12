// Tipos de domínio públicos do Vectra Hub.
// Só contêm campos que podem ser exibidos publicamente. Dados do perfil do jogo como carteira,
// compras, recibos, configurações, inventário e trava de sessão NUNCA entram aqui.

/** Ordem das abas do ranking. */
export const BOARDS = ["bots", "pvp", "ranked"] as const;
export type Board = (typeof BOARDS)[number];

/**
 * Ranking que abre por padrão (site e API). "bots" porque, hoje, quase todas as partidas do VECTRA
 * têm bots e o ranking PvP está vazio no jogo. Trocar aqui muda o padrão em todo o site.
 */
export const DEFAULT_BOARD: Board = "bots";

/** Filas do jogo (MatchConfig.KIND_* no repositório do Roblox). */
export type QueueKind = "Bomba" | "Rapida" | "Competitivo" | "MataMata" | "Facas";

export interface StatBlock {
  matches: number;
  wins: number;
  roundsWon: number;
  kills: number;
  deaths: number;
  headshots: number;
  shots: number;
  hits: number;
  damage: number;
  /** Abates por arma (id de WeaponConfig). */
  weaponKills: Record<string, number>;
}

export interface RankedStats {
  points: number;
  wins: number;
  losses: number;
  matches: number;
  peak: number;
}

export interface MatchRecord {
  playedAt: string; // ISO 8601
  result: "win" | "loss" | "none";
  queue: QueueKind;
  map: string | null;
  /** [time do jogador, time inimigo] */
  score: [number, number];
  kills: number;
  deaths: number;
  headshots: number;
  damage: number;
  mvp: boolean;
  vsBots: boolean;
  /** Pontos de ranque ganhos/perdidos (só Competitivo). */
  rankDelta: number | null;
}

export interface PublicPlayer {
  robloxUserId: number;
  displayName: string;
  username: string;
  avatarUrl: string | null;
  xp: number;
  pvp: StatBlock;
  bots: StatBlock;
  rankPvp: number;
  rankBots: number;
  ranked: RankedStats;
  /** Últimas partidas, mais nova primeiro (o jogo guarda até 10). */
  history: MatchRecord[];
  /** null quando o jogo não informa (ex.: perfis antigos). */
  firstSeen: string | null;
  lastSeen: string | null;
}

export interface LeaderboardEntry {
  position: number;
  robloxUserId: number;
  displayName: string;
  username: string;
  avatarUrl: string | null;
  score: number;
  matches: number;
  wins: number;
  level: number;
}

export interface LeaderboardQuery {
  board: Board;
  query: string;
  page: number;
  pageSize: number;
}

export interface LeaderboardPage {
  board: Board;
  entries: LeaderboardEntry[];
  page: number;
  pageSize: number;
  /** Total de jogadores no ranking depois da busca. */
  total: number;
  totalPages: number;
  query: string;
  /** Momento dos dados (geração das fixtures ou última sincronização); null antes da primeira. */
  updatedAt: string | null;
}

export interface HubOverview {
  rankedPlayers: number;
  matchParticipations: number;
  totalKills: number;
  updatedAt: string | null;
}

/** "mock": fixtures de demonstração. "supabase": dados do jogo sincronizados para o banco. */
export type DataSourceKind = "mock" | "supabase";

export interface DataSourceInfo {
  kind: DataSourceKind;
  /** true quando os dados são fictícios e precisam ser rotulados na interface. */
  isDemo: boolean;
}

export interface Season {
  id: string;
  name: string;
  subtitle: string;
  startsAt: string;
  endsAt: string;
}
