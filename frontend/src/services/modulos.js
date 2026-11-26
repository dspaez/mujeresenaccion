import { supabase } from '../lib/supabaseClient'

// Obtener todos los módulos (usado por las vistas públicas)
export async function getModulos() {
  const { data, error } = await supabase
    .from('modulos')
    .select('*')
  if (error) throw error
  return data
}

// Listar módulos ordenados por fecha de creación (panel administrativo)
export async function obtenerModulos() {
  try {
    const { data, error } = await supabase
      .from('modulos')
      .select('*')
      .order('fecha_creacion', { ascending: true })
    if (error) return { ok: false, data: [], error: error.message }
    return { ok: true, data, error: null }
  } catch {
    return { ok: false, data: [], error: 'No se pudieron cargar los módulos.' }
  }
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
