import { supabase } from '../lib/supabaseClient'

// Obtener los recursos de un módulo (usado por las vistas públicas)
export async function getRecursos(moduloId) {
  const { data, error } = await supabase
    .from('recursos')
    .select('*')
    .eq('modulo_id', moduloId)
  if (error) throw error
  return data
}

// Listar recursos con el título de su módulo (panel administrativo).
// Si se pasa moduloId, filtra por ese módulo.
export async function obtenerRecursos(moduloId = null) {
  try {
    let consulta = supabase
      .from('recursos')
      .select('*, modulos(titulo)')
      .order('fecha_creacion', { ascending: false })
    if (moduloId) consulta = consulta.eq('modulo_id', moduloId)

    const { data, error } = await consulta
    if (error) return { ok: false, data: [], error: error.message }
    return { ok: true, data, error: null }
  } catch {
    return { ok: false, data: [], error: 'No se pudieron cargar los recursos.' }
  }
}

// Registrar un recurso ya subido a Storage
export async function crearRecurso({ modulo_id, titulo, tipo, url_archivo, descripcion }) {
  try {
    const { data, error } = await supabase
      .from('recursos')
      .insert([{ modulo_id, titulo, tipo, url_archivo, descripcion }])
      .select('*, modulos(titulo)')
      .single()
    if (error) return { ok: false, data: null, error: error.message }
    return { ok: true, data, error: null }
  } catch {
    return { ok: false, data: null, error: 'No se pudo guardar el recurso.' }
  }
}

// Eliminar el registro de un recurso
export async function eliminarRecurso(id) {
  try {
    const { error } = await supabase
      .from('recursos')
      .delete()
      .eq('id', id)
    if (error) return { ok: false, data: null, error: error.message }
    return { ok: true, data: null, error: null }
  } catch {
    return { ok: false, data: null, error: 'No se pudo eliminar el recurso.' }
  }
}
