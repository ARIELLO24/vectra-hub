// Formatação pt-BR. Datas são formatadas em UTC para não depender do fuso do servidor
// (o mesmo HTML em build, teste e produção).

const integer = new Intl.NumberFormat("pt-BR");
const compact = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 });
const decimal = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 0 });
const dateLong = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const dateShort = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", timeZone: "UTC" });

export const formatInt = (n: number) => integer.format(n);
export const formatCompact = (n: number) => compact.format(n);
export const formatDecimal = (n: number | null) => (n === null ? "—" : decimal.format(n));
export const formatPercent = (n: number | null) => (n === null ? "—" : percent.format(n));
export const formatDate = (iso: string) => dateLong.format(new Date(iso));
export const formatDateShort = (iso: string) => dateShort.format(new Date(iso)).replace(".", "");

/** "2026-12-11" (sem hora) é tratado como data UTC. */
export const formatDay = (day: string) => dateLong.format(new Date(`${day}T00:00:00.000Z`));
