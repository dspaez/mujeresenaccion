import { supabase } from '../lib/supabaseClient'

/**
 * Función para subir un video al bucket de Supabase Storage.
 * @param {File} file - El archivo de video seleccionado por el usuario.
 * @returns {Promise<string|null>} - Retorna la URL pública del video o null si hay error.
 */
export const uploadVideo = async (file) => {
  try {
    // Genera un nombre único para evitar que videos con el mismo nombre se borren
    const fileExtension = file.name.split('.').pop()
    const fileName = `${Date.now()}_video.${fileExtension}`
    
    // Conexión directa con el bucket 'videos' de Supabase
    const { data, error } = await supabase.storage
      .from('videos')
      .upload(fileName, file, {
        cacheControl: '3600',
        upsert: false
      })

    if (error) throw error

    // Obtener la URL pública para que el frontend pueda reproducir el video
    const { data: publicUrlData } = supabase.storage
      .from('videos')
      .getPublicUrl(fileName)

    return publicUrlData.publicUrl
  } catch (error) {
    console.error('Error al subir el video:', error.message)
    return null
  }
}

/**
 * Función para listar todos los videos que están en el bucket.
 */
export const listVideos = async () => {
  try {
    const { data, error } = await supabase.storage
      .from('videos')
      .list('', {
        limit: 100,
        offset: 0,
        sortBy: { column: 'name', order: 'asc' }
      })

    if (error) throw error
    return data
  } catch (error) {
    console.error('Error al listar los videos:', error.message)
    return []
  }
}

/**
 * Función para eliminar un video del bucket mediante su nombre.
 */
export const deleteVideo = async (fileName) => {
  try {
    const { data, error } = await supabase.storage
      .from('videos')
      .remove([fileName])

    if (error) throw error
    return true
  } catch (error) {
    console.error('Error al eliminar el video:', error.message)
    return false
  }
}
// ============================================================
// Subida genérica para el panel administrativo
// Límites según docs/api-contract.md (DRS RNF-C-01 / RNF-C-02)
// ============================================================

const MB = 1024 * 1024

export const REGLAS_ARCHIVO = {
  video: {
    bucket: 'videos',
    maxBytes: 50 * MB,
    tipos: ['video/mp4'],
    aceptar: 'video/mp4',
    descripcion: 'MP4, máximo 50 MB',
  },
  pdf: {
    bucket: 'pdfs',
    maxBytes: 10 * MB,
    tipos: ['application/pdf'],
    aceptar: 'application/pdf',
    descripcion: 'PDF, máximo 10 MB',
  },
  imagen: {
    bucket: 'imagenes',
    maxBytes: 200 * 1024,
    tipos: ['image/jpeg', 'image/png', 'image/webp'],
    aceptar: 'image/jpeg,image/png,image/webp',
    descripcion: 'JPG, PNG o WebP, máximo 200 KB',
  },
}

// Verifica formato y tamaño antes de subir. Devuelve un mensaje de error o null.
export function validarArchivo(tipo, file) {
  const regla = REGLAS_ARCHIVO[tipo]
  if (!regla) return 'Tipo de recurso no válido.'
  if (!file) return 'Selecciona un archivo.'
  if (!regla.tipos.includes(file.type)) return `Formato no permitido. Usa: ${regla.descripcion}.`
  if (file.size > regla.maxBytes) return `El archivo es muy pesado. Límite: ${regla.descripcion}.`
  return null
}

// Sube un archivo al bucket que corresponde a su tipo y devuelve la URL pública
export async function subirArchivo(tipo, file) {
  const errorValidacion = validarArchivo(tipo, file)
  if (errorValidacion) return { ok: false, data: null, error: errorValidacion }

  try {
    const { bucket } = REGLAS_ARCHIVO[tipo]
    const extension = file.name.split('.').pop().toLowerCase()
    const nombreArchivo = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${extension}`

    const { error } = await supabase.storage
      .from(bucket)
      .upload(nombreArchivo, file, { cacheControl: '3600', upsert: false })
    if (error) return { ok: false, data: null, error: error.message }

    const { data } = supabase.storage.from(bucket).getPublicUrl(nombreArchivo)
    return { ok: true, data: data.publicUrl, error: null }
  } catch {
    return { ok: false, data: null, error: 'No se pudo subir el archivo.' }
  }
}

// Elimina un archivo de Storage a partir de su URL pública.
// Si la URL no pertenece a nuestros buckets (ej. un enlace externo), no hace nada.
export async function eliminarArchivoPorUrl(url) {
  if (!url) return { ok: true, error: null }
  const coincidencia = url.match(/\/storage\/v1\/object\/public\/(videos|pdfs|imagenes)\/(.+)$/)
  if (!coincidencia) return { ok: true, error: null }

  try {
    const [, bucket, ruta] = coincidencia
    const { error } = await supabase.storage.from(bucket).remove([decodeURIComponent(ruta)])
    if (error) return { ok: false, error: error.message }
    return { ok: true, error: null }
  } catch {
    return { ok: false, error: 'No se pudo eliminar el archivo.' }
  }
}
