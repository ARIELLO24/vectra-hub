import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Confere "Authorization: Bearer <segredo>" em tempo constante.
 * Os dois lados passam por SHA-256 para que o tamanho do segredo não vaze pelo tempo de comparação.
 */
export function isAuthorizedSyncRequest(authorization: string | null, secret: string): boolean {
  if (!authorization || !secret) return false;
  const match = /^Bearer (.+)$/.exec(authorization);
  if (!match) return false;
  const a = createHash("sha256").update(match[1]).digest();
  const b = createHash("sha256").update(secret).digest();
  return timingSafeEqual(a, b);
}
