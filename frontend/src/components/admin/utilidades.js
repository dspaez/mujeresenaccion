// Utilidades compartidas del panel administrativo

export const claseCampo =
  'w-full px-4 py-3 rounded-xl bg-white border border-pink-200 text-[#3d2233] text-sm outline-none focus:border-[#d63384] focus:ring-2 focus:ring-[#FDE6F0]'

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
