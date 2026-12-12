// Cliente mínimo do Roblox Open Cloud v2, só leitura.
// Endpoints e permissões conferidos na documentação oficial (create.roblox.com/docs/cloud, 2026-12-13):
//   GET /cloud/v2/universes/{u}/ordered-data-stores/{store}/scopes/{scope}/entries
//       ?maxPageSize (máx. 100) &pageToken &orderBy=value desc
//       → { orderedDataStoreEntries: [{ path, value, id }], nextPageToken }
//       permissão: universe.ordered-data-store.scope.entry:read
//   GET /cloud/v2/universes/{u}/data-stores/{store}/entries/{entry}
//       → { value, revisionId, etag, ... }   permissão: universe-datastores.objects:read
//   GET /cloud/v2/users/{id} → { name, displayName, ... }
// Autenticação: cabeçalho x-api-key. Limite estourado: HTTP 429 (sem Retry-After documentado).
// O orçamento de leitura é COMPARTILHADO com os servidores do jogo: o ritmo aqui é deliberadamente baixo.

const BASE_URL = "https://apis.roblox.com";

export class OpenCloudError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
    readonly retryable: boolean,
  ) {
    super(message);
    this.name = "OpenCloudError";
  }
}

export interface OpenCloudOptions {
  apiKey: string;
  universeId: string;
  fetch?: typeof fetch;
  /** Limite próprio de requisições por minuto (padrão 120). */
  maxRequestsPerMinute?: number;
  /** Tentativas extras em 429/5xx/rede (padrão 4). */
  maxRetries?: number;
  timeoutMs?: number;
  /** Injetável nos testes. */
  sleep?: (ms: number) => Promise<void>;
  now?: () => number;
  random?: () => number;
}

export interface OrderedEntry {
  id: string;
  value: number;
}

export interface DataStoreEntry {
  value: unknown;
  revisionId: string | null;
}

export interface RobloxUser {
  name: string;
  displayName: string;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function createOpenCloudClient(options: OpenCloudOptions) {
  const doFetch = options.fetch ?? fetch;
  const sleep = options.sleep ?? defaultSleep;
  const now = options.now ?? Date.now;
  const random = options.random ?? Math.random;
  const maxRetries = options.maxRetries ?? 4;
  const timeoutMs = options.timeoutMs ?? 10_000;
  const minIntervalMs = Math.ceil(60_000 / (options.maxRequestsPerMinute ?? 120));
  const universe = encodeURIComponent(options.universeId);

  if (!/^\d+$/.test(options.universeId)) throw new OpenCloudError("universeId inválido.", null, false);

  let nextSlot = 0;
  async function throttle() {
    const t = now();
    const wait = Math.max(0, nextSlot - t);
    nextSlot = Math.max(t, nextSlot) + minIntervalMs;
    if (wait > 0) await sleep(wait);
  }

  /** GET com limite de ritmo e novas tentativas. 404 devolve null. Erros nunca incluem a chave. */
  async function get<T>(path: string): Promise<T | null> {
    for (let attempt = 0; ; attempt++) {
      await throttle();
      let response: Response;
      try {
        response = await doFetch(`${BASE_URL}${path}`, {
          method: "GET",
          headers: { "x-api-key": options.apiKey, accept: "application/json" },
          signal: AbortSignal.timeout(timeoutMs),
          cache: "no-store",
        });
      } catch {
        if (attempt < maxRetries) {
          await backoff(attempt);
          continue;
        }
        throw new OpenCloudError("Falha de rede ao falar com o Open Cloud.", null, true);
      }

      if (response.ok) return (await response.json()) as T;
      if (response.status === 404) return null;

      const retryable = response.status === 429 || response.status >= 500;
      if (retryable && attempt < maxRetries) {
        await backoff(attempt);
        continue;
      }
      throw new OpenCloudError(describe(response.status), response.status, retryable);
    }
  }

  // Espera exponencial com jitter: ~1s, 2s, 4s, 8s (+ até 50%), teto de 30 s.
  async function backoff(attempt: number) {
    const base = Math.min(30_000, 1000 * 2 ** attempt);
    await sleep(base + Math.floor(random() * base * 0.5));
  }

  async function listOrderedPage(store: string, { scope = "global", pageSize = 100, pageToken = "" } = {}) {
    const query = new URLSearchParams({ maxPageSize: String(pageSize), orderBy: "value desc" });
    if (pageToken) query.set("pageToken", pageToken);
    const page = await get<{ orderedDataStoreEntries?: { id?: unknown; value?: unknown }[]; nextPageToken?: string }>(
      `/cloud/v2/universes/${universe}/ordered-data-stores/${encodeURIComponent(store)}/scopes/${encodeURIComponent(scope)}/entries?${query}`,
    );
    const entries: OrderedEntry[] = [];
    for (const entry of page?.orderedDataStoreEntries ?? []) {
      if (typeof entry.id === "string" && typeof entry.value === "number") entries.push({ id: entry.id, value: entry.value });
    }
    return {
      entries,
      nextPageToken: (page?.orderedDataStoreEntries?.length ?? 0) > 0 ? page?.nextPageToken ?? "" : "",
    };
  }

  return {
    listOrderedPage,
    /** Entradas de um OrderedDataStore, da maior para a menor, até `limit` itens. */
    async listOrderedEntries(store: string, { scope = "global", limit = 100 } = {}): Promise<OrderedEntry[]> {
      const out: OrderedEntry[] = [];
      let pageToken = "";
      while (out.length < limit) {
        const pageSize = Math.min(100, limit - out.length);
        const page = await listOrderedPage(store, { scope, pageSize, pageToken });
        out.push(...page.entries);
        pageToken = page.nextPageToken;
        if (!pageToken) break;
      }
      return out.slice(0, limit);
    },

    /** Uma entrada de DataStore padrão (null se não existe). */
    async getEntry(store: string, entryId: string): Promise<DataStoreEntry | null> {
      const data = await get<{ value?: unknown; revisionId?: unknown }>(
        `/cloud/v2/universes/${universe}/data-stores/${encodeURIComponent(store)}/entries/${encodeURIComponent(entryId)}`,
      );
      if (!data) return null;
      return { value: data.value, revisionId: typeof data.revisionId === "string" ? data.revisionId : null };
    },

    async getUser(userId: number): Promise<RobloxUser | null> {
      const data = await get<{ name?: unknown; displayName?: unknown }>(`/cloud/v2/users/${userId}`);
      if (!data || typeof data.name !== "string") return null;
      return { name: data.name, displayName: typeof data.displayName === "string" && data.displayName ? data.displayName : data.name };
    },
  };
}

export type OpenCloudClient = ReturnType<typeof createOpenCloudClient>;

function describe(status: number): string {
  if (status === 401 || status === 403) return `Open Cloud recusou a chave (HTTP ${status}). Confira permissões e restrições da API key.`;
  if (status === 429) return "Limite de requisições do Open Cloud atingido (HTTP 429).";
  if (status >= 500) return `Open Cloud indisponível (HTTP ${status}).`;
  return `Open Cloud respondeu HTTP ${status}.`;
}
