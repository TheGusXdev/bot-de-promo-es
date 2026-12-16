import { config } from '../config.js';

/** "08:30" -> minutos desde a meia-noite (inválido -> null). */
export function paraMinutos(texto) {
  const m = String(texto ?? '').trim().match(/^(\d{1,2})(?::(\d{2}))?$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2] ?? 0);
  if (h > 24 || min > 59 || (h === 24 && min > 0)) return null;
  return h * 60 + min;
}

/**
 * Janela de horário em que o bot posta (ex.: 08:00 às 23:00). Também vale
 * virando a noite (ex.: 18:00 às 02:00). Desligada = posta a qualquer hora.
 */
export function dentroDoHorario(agora = new Date(), { ativo = config.horarioAtivo, inicio = config.horarioInicio, fim = config.horarioFim } = {}) {
  if (!ativo) return true;
  const ini = paraMinutos(inicio);
  const f = paraMinutos(fim);
  if (ini === null || f === null || ini === f) return true;
  const atual = agora.getHours() * 60 + agora.getMinutes();
  return ini < f ? atual >= ini && atual < f : atual >= ini || atual < f;
}

/** Texto curto para o painel e o cmd, ex.: "volta às 08:00". */
export function textoHorario() {
  if (!config.horarioAtivo) return 'a qualquer hora';
  return `das ${config.horarioInicio} às ${config.horarioFim}`;
}
