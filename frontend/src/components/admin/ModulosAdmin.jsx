import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { obtenerModulos, crearModulo, actualizarModulo, eliminarModulo, generarSlug } from '../../services/modulos'
import { obtenerRecursos } from '../../services/recursos'
import { subirArchivo, eliminarArchivoPorUrl, REGLAS_ARCHIVO } from '../../services/storage'
import {
  Tarjeta, TituloSeccion, Boton, Campo, Alerta, Cargando, Vacio, BotonEliminar,
} from './ui'
import { claseCampo } from './utilidades'

const FORM_VACIO = { titulo: '', descripcion: '', slug: '', orden: '' }
// Rutas que ya usa la aplicación y no pueden ser slug de un módulo
const SLUGS_RESERVADOS = ['sugerencias']

export default function ModulosAdmin() {
  const [modulos, setModulos] = useState(null)
  const [error, setError] = useState('')
  const [exito, setExito] = useState('')

  // Formulario: null = cerrado, 'nuevo' = crear, objeto = editar
  const [editando, setEditando] = useState(null)
  const [form, setForm] = useState(FORM_VACIO)
  const [imagen, setImagen] = useState(null)
  const [guardando, setGuardando] = useState(false)
  // Mientras sea false, el slug se genera solo a partir del título
  const [slugEditado, setSlugEditado] = useState(false)

  const cargar = async () => {
    const { ok, data, error } = await obtenerModulos()
    if (ok) setModulos(data)
    else setError(error)
  }

  useEffect(() => {
    obtenerModulos().then(({ ok, data, error }) => {
      if (ok) setModulos(data)
      else setError(error)
    })
  }, [])

  const abrirFormulario = (modulo = null) => {
    setEditando(modulo || 'nuevo')
    setForm(
      modulo
        ? {
            titulo: modulo.titulo,
            descripcion: modulo.descripcion || '',
            slug: modulo.slug || '',
            orden: modulo.orden ?? '',
          }
        : { ...FORM_VACIO, orden: (modulos?.length || 0) + 1 },
    )
    setSlugEditado(Boolean(modulo?.slug))
    setImagen(null)
    setError('')
    setExito('')
  }

  const cerrarFormulario = () => {
    setEditando(null)
    setForm(FORM_VACIO)
    setImagen(null)
  }

  const guardar = async (e) => {
    e.preventDefault()
    if (!form.titulo.trim()) {
      setError('El título es obligatorio.')
      return
    }
    const slug = generarSlug(form.slug || form.titulo)
    if (!slug) {
      setError('La dirección web del módulo no es válida.')
      return
    }
    if (SLUGS_RESERVADOS.includes(slug)) {
      setError(`"${slug}" ya lo usa otra página del sitio. Elige otra dirección web.`)
      return
    }
    setGuardando(true)
    setError('')

    // Subir imagen nueva si se eligió una
    let imagen_url = editando !== 'nuevo' ? editando.imagen_url : null
    if (imagen) {
      const subida = await subirArchivo('imagen', imagen)
      if (!subida.ok) {
        setGuardando(false)
        setError(subida.error)
        return
      }
      imagen_url = subida.data
    }

    const datos = {
      titulo: form.titulo.trim(),
      descripcion: form.descripcion.trim(),
      imagen_url,
      slug,
      orden: form.orden === '' ? 0 : Number(form.orden),
    }
    const resultado =
      editando === 'nuevo' ? await crearModulo(datos) : await actualizarModulo(editando.id, datos)

    if (!resultado.ok) {
      // Si falló el guardado, no dejar la imagen nueva huérfana en Storage
      if (imagen) await eliminarArchivoPorUrl(imagen_url)
      setGuardando(false)
      setError(
        resultado.error.includes('modulos_slug_key')
          ? `Ya existe un módulo con la dirección "/modulo/${slug}".`
          : resultado.error,
      )
      return
    }

    // Al reemplazar la imagen, borrar la anterior
    if (imagen && editando !== 'nuevo' && editando.imagen_url) {
      await eliminarArchivoPorUrl(editando.imagen_url)
    }

    setGuardando(false)
    setExito(editando === 'nuevo' ? 'Módulo creado.' : 'Módulo actualizado.')
    cerrarFormulario()
    cargar()
  }

  const eliminar = async (modulo) => {
    setError('')
    setExito('')
    // Los recursos se borran en cascada en la BD, pero sus archivos no:
    // se eliminan primero de Storage.
    const { data: recursos } = await obtenerRecursos(modulo.id)
    const { ok, error } = await eliminarModulo(modulo.id)
    if (!ok) {
      setError(error)
      return
    }
    await Promise.all([
      ...recursos.map((r) => eliminarArchivoPorUrl(r.url_archivo)),
      eliminarArchivoPorUrl(modulo.imagen_url),
    ])
    setExito(`Módulo "${modulo.titulo}" eliminado.`)
    cargar()
  }

  return (
    <div>
      <TituloSeccion
        icono="fa-layer-group"
        titulo="Módulos"
        descripcion="Los módulos agrupan los videos, PDFs e imágenes de cada tema."
        accion={
          !editando && (
            <Boton onClick={() => abrirFormulario()}>
              <i className="fa-solid fa-plus"></i> Nuevo módulo
            </Boton>
          )
        }
      />

      <Alerta onCerrar={() => setError('')}>{error}</Alerta>
      <Alerta tipo="exito" onCerrar={() => setExito('')}>{exito}</Alerta>

      {editando && (
        <Tarjeta className="mb-6">
          <h3 className="text-[#3d2233] font-semibold mb-4">
            {editando === 'nuevo' ? 'Nuevo módulo' : `Editar: ${editando.titulo}`}
          </h3>
          <form onSubmit={guardar}>
            <Campo etiqueta="Título *">
              <input
                className={claseCampo}
                value={form.titulo}
                onChange={(e) =>
                  setForm({
                    ...form,
                    titulo: e.target.value,
                    slug: slugEditado ? form.slug : generarSlug(e.target.value),
                  })
                }
                placeholder="Ej. Nutrición"
                maxLength={120}
              />
            </Campo>
            <Campo etiqueta="Descripción">
              <textarea
                className={`${claseCampo} min-h-24`}
                value={form.descripcion}
                onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                placeholder="Breve descripción del contenido del módulo"
                maxLength={500}
              />
            </Campo>
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-x-4">
              <Campo
                etiqueta="Dirección web"
                ayuda={`La página pública será /modulo/${generarSlug(form.slug || form.titulo) || '...'}`}
              >
                <div className="flex items-center rounded-xl border border-pink-200 bg-white focus-within:border-[#d63384] focus-within:ring-2 focus-within:ring-[#FDE6F0]">
                  <span className="pl-4 text-sm text-[#9a7f8c] select-none">/modulo/</span>
                  <input
                    className="flex-1 min-w-0 px-1 py-3 bg-transparent text-sm text-[#3d2233] outline-none"
                    value={form.slug}
                    onChange={(e) => {
                      setSlugEditado(true)
                      setForm({ ...form, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })
                    }}
                    placeholder="nutricion"
                    maxLength={80}
                  />
                </div>
              </Campo>
              <Campo etiqueta="Orden" ayuda="Posición en el listado">
                <input
                  type="number"
                  min="0"
                  className={claseCampo}
                  value={form.orden}
                  onChange={(e) => setForm({ ...form, orden: e.target.value })}
                />
              </Campo>
            </div>
            <Campo
              etiqueta="Imagen de portada"
              ayuda={`${REGLAS_ARCHIVO.imagen.descripcion}.${editando !== 'nuevo' && editando.imagen_url ? ' Déjalo vacío para conservar la actual.' : ''}`}
            >
              <input
                type="file"
                accept={REGLAS_ARCHIVO.imagen.aceptar}
                onChange={(e) => setImagen(e.target.files[0] || null)}
                className="block w-full text-sm text-[#664455] file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-[#FDE6F0] file:text-[#d63384] file:font-semibold hover:file:bg-pink-200"
              />
            </Campo>
            <div className="flex gap-3 mt-2">
              <Boton type="submit" disabled={guardando}>
                {guardando ? 'Guardando...' : 'Guardar'}
              </Boton>
              <Boton type="button" variante="secundario" onClick={cerrarFormulario} disabled={guardando}>
                Cancelar
              </Boton>
            </div>
          </form>
        </Tarjeta>
      )}

      {!modulos && !error && <Cargando />}
      {modulos && modulos.length === 0 && (
        <Tarjeta>
          <Vacio icono="fa-layer-group" texto="Todavía no hay módulos. Crea el primero con «Nuevo módulo»." />
        </Tarjeta>
      )}

      {modulos && modulos.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {modulos.map((m) => (
            <Tarjeta key={m.id} className="flex gap-4">
              <div className="w-20 h-20 rounded-xl bg-[#fdf5f0] overflow-hidden shrink-0 flex items-center justify-center">
                {m.imagen_url ? (
                  <img src={m.imagen_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <i className="fa-solid fa-image text-2xl text-[#9a7f8c]"></i>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-[#3d2233] font-semibold truncate">{m.titulo}</h3>
                <p className="text-[#664455] text-sm mt-1 line-clamp-2">
                  {m.descripcion || <span className="text-[#9a7f8c]">Sin descripción</span>}
                </p>
                <div className="flex flex-wrap gap-4 mt-3">
                  <button
                    onClick={() => abrirFormulario(m)}
                    className="text-[#d63384] hover:underline text-sm inline-flex items-center gap-1.5"
                  >
                    <i className="fa-solid fa-pen"></i> Editar
                  </button>
                  {m.slug && (
                    <Link
                      to={`/modulo/${m.slug}`}
                      target="_blank"
                      className="text-[#664455] hover:text-[#d63384] text-sm inline-flex items-center gap-1.5"
                    >
                      <i className="fa-solid fa-arrow-up-right-from-square"></i> Ver página
                    </Link>
                  )}
                  <BotonEliminar onConfirmar={() => eliminar(m)} />
                </div>
              </div>
            </Tarjeta>
          ))}
        </div>
      )}
    </div>
  )
}
