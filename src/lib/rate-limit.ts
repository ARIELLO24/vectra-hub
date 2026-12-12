/**
 * Limite de tentativas em janela fixa, em memória.
 * Limitação: vale por instância do servidor (não é compartilhado entre réplicas/serverless).
 * Complementa o limite do próprio Supabase Auth (1 link por e-mail a cada 60 s).
 */
export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return {
    /** true se a tentativa é permitida (e a registra). */
    check(key: string, now: number = Date.now()): boolean {
      const entry = hits.get(key);
      if (!entry || now >= entry.resetAt) {
        hits.set(key, { count: 1, resetAt: now + windowMs });
        if (hits.size > 10_000) {
          for (const [k, v] of hits) if (now >= v.resetAt) hits.delete(k);
        }
        return true;
      }
      if (entry.count >= limit) return false;
      entry.count += 1;
      return true;
    },
  };
}
