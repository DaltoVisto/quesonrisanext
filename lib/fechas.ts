// Utilidades de fecha y horarios. Todo se calcula en hora LOCAL del navegador
// (no en UTC), para que en Argentina "hoy" sea siempre el día correcto.

/** Cuántos días hacia adelante se puede pedir un turno. */
export const DIAS_ANTICIPACION = 60;

/** Días de atención: 2 = martes, 4 = jueves. */
export const DIAS_ATENCION = [2, 4];

export function aFechaISO(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function hoyISO(): string {
  return aFechaISO(new Date());
}

export function maxFechaISO(): string {
  const d = new Date();
  d.setDate(d.getDate() + DIAS_ANTICIPACION);
  return aFechaISO(d);
}

/** Convierte "2026-12-03" en "03/12/2026". */
export function fechaLegible(iso: string): string {
  const [yyyy, mm, dd] = iso.split("-");
  if (!yyyy || !mm || !dd) return iso;
  return `${dd}/${mm}/${yyyy}`;
}

/** Devuelve true si la fecha ISO cae martes o jueves. */
export function esDiaDeAtencion(iso: string): boolean {
  const [yyyy, mm, dd] = iso.split("-").map(Number);
  const dia = new Date(yyyy, mm - 1, dd).getDay();
  return DIAS_ATENCION.includes(dia);
}

/** Horarios de 09:00 a 16:00 cada 30 minutos. */
export function generarHorarios(): string[] {
  const slots: string[] = [];
  for (let minutos = 9 * 60; minutos <= 16 * 60; minutos += 30) {
    const h = String(Math.floor(minutos / 60)).padStart(2, "0");
    const m = String(minutos % 60).padStart(2, "0");
    slots.push(`${h}:${m}`);
  }
  return slots;
}

/** Si la fecha es hoy, descarta los horarios que ya pasaron. */
export function horariosFuturos(fecha: string, horarios: string[]): string[] {
  if (fecha !== hoyISO()) return horarios;
  const ahora = new Date();
  const minutosAhora = ahora.getHours() * 60 + ahora.getMinutes();
  return horarios.filter((h) => {
    const [hh, mm] = h.split(":").map(Number);
    return hh * 60 + mm > minutosAhora;
  });
}

/** true si la fecha y hora del turno todavía no pasaron (hora local). */
export function esFuturo(fecha: string, hora: string): boolean {
  const [yyyy, mm, dd] = fecha.split("-").map(Number);
  const [hh, min] = hora.split(":").map(Number);
  if ([yyyy, mm, dd, hh, min].some((n) => Number.isNaN(n))) return false;
  return new Date(yyyy, mm - 1, dd, hh, min).getTime() > Date.now();
}

/** ID del documento que "reserva" un horario: uno solo por fecha+hora. */
export function idSlot(fecha: string, hora: string): string {
  return `${fecha}_${hora.replace(":", "")}`;
}
