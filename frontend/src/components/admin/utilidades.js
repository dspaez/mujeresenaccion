// Utilidades compartidas del panel administrativo

export const claseCampo =
  'w-full px-4 py-3 rounded-xl bg-[#f4f0c9] text-[#07152d] text-sm outline-none focus:shadow-[0_0_10px_#00f7ff]'

// Las columnas de fecha son TIMESTAMP sin zona horaria y Supabase guarda
// NOW() en UTC. Sin la "Z", el navegador lo leería como hora local
// (en Ecuador saldría 5 horas adelantado).
export function formatearFecha(fecha) {
  if (!fecha) return ''
  const enUtc = /[zZ]|[+-]\d{2}:?\d{2}$/.test(fecha) ? fecha : `${fecha}Z`
  return new Date(enUtc).toLocaleString('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
