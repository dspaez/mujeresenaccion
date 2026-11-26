import { supabase } from '../lib/supabaseClient'

// Contar filas de una tabla sin descargar los datos
async function contar(tabla) {
  const { count, error } = await supabase
    .from(tabla)
    .select('*', { count: 'exact', head: true })
  if (error) throw error
  return count ?? 0
}

// Resumen de uso para el panel administrativo (GET /metricas/resumen)
// Devuelve totales y los recursos más vistos.
export async function obtenerResumen() {
  try {
    const [totalModulos, totalRecursos, totalSugerencias, totalVistas] = await Promise.all([
      contar('modulos'),
      contar('recursos'),
      contar('sugerencias'),
      contar('visualizaciones'),
    ])

    const { data: vistas, error } = await supabase
      .from('visualizaciones')
      .select('recurso_id, recursos(titulo, tipo, modulos(titulo))')
    if (error) throw error

    // Agrupar visualizaciones por recurso
    const conteo = {}
    for (const v of vistas || []) {
      if (!v.recurso_id) continue
      if (!conteo[v.recurso_id]) {
        conteo[v.recurso_id] = {
          id: v.recurso_id,
          titulo: v.recursos?.titulo || 'Recurso eliminado',
          tipo: v.recursos?.tipo || '',
          modulo: v.recursos?.modulos?.titulo || '',
          vistas: 0,
        }
      }
      conteo[v.recurso_id].vistas += 1
    }
    const recursosPopulares = Object.values(conteo)
      .sort((a, b) => b.vistas - a.vistas)
      .slice(0, 5)

    return {
      ok: true,
      data: { totalModulos, totalRecursos, totalSugerencias, totalVistas, recursosPopulares },
      error: null,
    }
  } catch (e) {
    return { ok: false, data: null, error: e?.message || 'No se pudieron cargar las métricas.' }
  }
}
