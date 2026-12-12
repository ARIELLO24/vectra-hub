import { z } from "zod";
import { BOARDS, DEFAULT_BOARD } from "@/types/vectra";

export const LEADERBOARD_PAGE_SIZE = 20;
export const SEARCH_MAX_LENGTH = 40;

const firstValue = (value: unknown) => (Array.isArray(value) ? value[0] : value);

/**
 * Parâmetros de URL do ranking. Valores inválidos caem no padrão em vez de quebrar a página:
 * a URL é entrada do usuário e um link antigo ou editado à mão não deve gerar erro 500.
 */
export const leaderboardParamsSchema = z.object({
  board: z.preprocess(firstValue, z.enum(BOARDS)).catch(DEFAULT_BOARD),
  q: z
    .preprocess(firstValue, z.string())
    .transform((s) => s.trim().slice(0, SEARCH_MAX_LENGTH))
    .catch(""),
  page: z
    .preprocess(firstValue, z.coerce.number().int().min(1).max(10_000))
    .catch(1),
});

export type LeaderboardParams = z.infer<typeof leaderboardParamsSchema>;

export function parseLeaderboardParams(raw: Record<string, unknown>): LeaderboardParams {
  return leaderboardParamsSchema.parse(raw);
}

/** IDs de usuário do Roblox são inteiros positivos; aceita só dígitos (sem "1e3", "0x10", espaços). */
export const robloxUserIdSchema = z
  .string()
  .regex(/^[1-9]\d{0,15}$/)
  .transform(Number)
  .refine(Number.isSafeInteger);

export function parseRobloxUserId(raw: string): number | null {
  const result = robloxUserIdSchema.safeParse(raw);
  return result.success ? result.data : null;
}
