import { supabase } from '../lib/supabaseClient'

// Obtener todos los módulos (usado por las vistas públicas)
export async function getModulos() {
  const { data, error } = await supabase
    .from('modulos')
    .select('*')
  if (error) throw error
  return data
}

// Listar módulos en el orden definido por la administradora.
// conTiposRecursos: incluye el tipo de cada recurso (para contar videos, PDFs, etc.)
export async function obtenerModulos({ conTiposRecursos = false } = {}) {
  try {
    const { data, error } = await supabase
      .from('modulos')
      .select(conTiposRecursos ? '*, recursos(tipo)' : '*')
      .order('orden', { ascending: true })
      .order('fecha_creacion', { ascending: true })
    if (error) return { ok: false, data: [], error: error.message }
    return { ok: true, data, error: null }
  } catch {
    return { ok: false, data: [], error: 'No se pudieron cargar los módulos.' }
  }
}

// Obtener un módulo por su slug con todos sus recursos (página pública /modulo/:slug)
export async function obtenerModuloPorSlug(slug) {
  try {
    const { data, error } = await supabase
      .from('modulos')
      .select('*, recursos(*)')
      .eq('slug', slug)
      .order('fecha_creacion', { referencedTable: 'recursos', ascending: true })
      .maybeSingle()
    if (error) return { ok: false, data: null, error: error.message }
    return { ok: true, data, error: null }
  } catch {
    return { ok: false, data: null, error: 'No se pudo cargar el módulo.' }
  }
}

// Convierte un título en slug para la URL: "Cuidado de la Piel" -> "cuidado-de-la-piel"
export function generarSlug(texto) {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// Crear un módulo (solo administradoras, validado por RLS)
export async function crearModulo({ titulo, descripcion, imagen_url }) {
  try {
    const { data, error } = await supabase
      .from('modulos')
      .insert([{ titulo, descripcion, imagen_url }])
      .select()
      .single()
    if (error) return { ok: false, data: null, error: error.message }
    return { ok: true, data, error: null }
  } catch {
    return { ok: false, data: null, error: 'No se pudo crear el módulo.' }
  }
}

// Editar un módulo existente
export async function actualizarModulo(id, cambios) {
  try {
    const { data, error } = await supabase
      .from('modulos')
      .update(cambios)
      .eq('id', id)
      .select()
      .single()
    if (error) return { ok: false, data: null, error: error.message }
    return { ok: true, data, error: null }
  } catch {
    return { ok: false, data: null, error: 'No se pudo actualizar el módulo.' }
  }
}

// Eliminar un módulo (sus recursos se eliminan en cascada en la BD)
export async function eliminarModulo(id) {
  try {
    const { error } = await supabase
      .from('modulos')
      .delete()
      .eq('id', id)
    if (error) return { ok: false, data: null, error: error.message }
    return { ok: true, data: null, error: null }
  } catch {
    return { ok: false, data: null, error: 'No se pudo eliminar el módulo.' }
  }
}
