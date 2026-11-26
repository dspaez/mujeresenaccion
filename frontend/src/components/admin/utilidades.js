// Utilidades compartidas del panel administrativo

export const claseCampo =
  'w-full px-4 py-3 rounded-xl bg-[#f4f0c9] text-[#07152d] text-sm outline-none focus:shadow-[0_0_10px_#00f7ff]'

export function formatearFecha(fecha) {
  if (!fecha) return ''
  return new Date(fecha).toLocaleDateString('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
