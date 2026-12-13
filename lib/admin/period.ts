import { TIME_ZONE } from "@/lib/utils/format";

/** Brasília não adota horário de verão desde 2019. */
const OFFSET = "-03:00";

export const PERIOD_PRESETS = [
  { value: "hoje", label: "Hoje" },
  { value: "7d", label: "Últimos 7 dias" },
  { value: "30d", label: "Últimos 30 dias" },
  { value: "mes", label: "Este mês" },
  { value: "ano", label: "Este ano" },
  { value: "personalizado", label: "Personalizado" },
] as const;
export type PeriodPreset = (typeof PERIOD_PRESETS)[number]["value"];

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Data local (YYYY-MM-DD) no fuso da loja. */
export function localDate(date: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

/** Valor para <input type="datetime-local"> no fuso da loja. */
export function localDateTime(date: Date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value])
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

function addDays(isoDate: string, days: number) {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function startOfDay(isoDate: string) {
  return `${isoDate}T00:00:00${OFFSET}`;
}

export interface ResolvedPeriod {
  preset: PeriodPreset;
  /** Datas locais inclusivas, para exibir nos inputs. */
  fromDate: string;
  toDate: string;
  /** Intervalo [from, to) em ISO com fuso, para consultas. */
  from: string;
  to: string;
  label: string;
}

/** Converte os parâmetros de período (preset ou intervalo personalizado) em intervalo de consulta. */
export function resolvePeriod(presetParam: string, de: string, ate: string, fallback: PeriodPreset = "30d", now = new Date()): ResolvedPeriod {
  const today = localDate(now);
  let preset = (PERIOD_PRESETS.some((p) => p.value === presetParam) ? presetParam : fallback) as PeriodPreset;
  let fromDate = today;
  let toDate = today;

  switch (preset) {
    case "hoje":
      break;
    case "7d":
      fromDate = addDays(today, -6);
      break;
    case "30d":
      fromDate = addDays(today, -29);
      break;
    case "mes":
      fromDate = `${today.slice(0, 7)}-01`;
      break;
    case "ano":
      fromDate = `${today.slice(0, 4)}-01-01`;
      break;
    case "personalizado":
      if (ISO_DATE.test(de) && ISO_DATE.test(ate) && de <= ate) {
        fromDate = de;
        toDate = ate;
      } else if (ISO_DATE.test(de) && !ate) {
        fromDate = de;
      } else {
        preset = fallback;
        return resolvePeriod(fallback, "", "", fallback, now);
      }
      break;
  }

  const label =
    preset === "personalizado"
      ? `${fromDate.split("-").reverse().join("/")} a ${toDate.split("-").reverse().join("/")}`
      : PERIOD_PRESETS.find((p) => p.value === preset)!.label;

  return { preset, fromDate, toDate, from: startOfDay(fromDate), to: startOfDay(addDays(toDate, 1)), label };
}
