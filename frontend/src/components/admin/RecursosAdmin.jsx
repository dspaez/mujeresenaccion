import { useEffect, useState } from 'react'
import { obtenerModulos } from '../../services/modulos'
import { obtenerRecursos, crearRecurso, eliminarRecurso } from '../../services/recursos'
import { subirArchivo, eliminarArchivoPorUrl, validarArchivo, REGLAS_ARCHIVO } from '../../services/storage'
import {
  Tarjeta, TituloSeccion, Boton, Campo, Alerta, Cargando, Vacio, BotonEliminar,
} from './ui'
import { claseCampo, formatearFecha } from './utilidades'

const TIPOS = [
  { valor: 'video', etiqueta: 'Video', icono: 'fa-circle-play' },
  { valor: 'pdf', etiqueta: 'PDF', icono: 'fa-file-pdf' },
  { valor: 'imagen', etiqueta: 'Imagen', icono: 'fa-image' },
]
const ICONO_TIPO = Object.fromEntries(TIPOS.map((t) => [t.valor, t.icono]))

const FORM_VACIO = { modulo_id: '', titulo: '', tipo: 'video', descripcion: '' }

export default function RecursosAdmin({ irA }) {
  const [modulos, setModulos] = useState(null)
  const [recursos, setRecursos] = useState(null)
  const [filtroModulo, setFiltroModulo] = useState('')
  const [error, setError] = useState('')
  const [exito, setExito] = useState('')

  const [formAbierto, setFormAbierto] = useState(false)
  const [form, setForm] = useState(FORM_VACIO)
  const [archivo, setArchivo] = useState(null)
  const [guardando, setGuardando] = useState(false)
  // Cambia para limpiar el input de archivo después de guardar
  const [claveArchivo, setClaveArchivo] = useState(0)

  const cargarRecursos = async (moduloId = filtroModulo) => {
    const { ok, data, error } = await obtenerRecursos(moduloId || null)
    if (ok) setRecursos(data)
    else setError(error)
  }

  useEffect(() => {
    obtenerModulos().then(({ ok, data, error }) => {
      if (ok) setModulos(data)
      else setError(error)
    })
    obtenerRecursos().then(({ ok, data, error }) => {
      if (ok) setRecursos(data)
      else setError(error)
    })
  }, [])

  const cambiarFiltro = (moduloId) => {
    setFiltroModulo(moduloId)
    setRecursos(null)
    cargarRecursos(moduloId)
  }

  const abrirFormulario = () => {
    setForm({ ...FORM_VACIO, modulo_id: filtroModulo || modulos?.[0]?.id || '' })
    setArchivo(null)
    setFormAbierto(true)
    setError('')
    setExito('')
  }

  const elegirArchivo = (file) => {
    setArchivo(file || null)
    if (file) {
      const problema = validarArchivo(form.tipo, file)
      setError(problema || '')
      // Sugerir título a partir del nombre del archivo
      if (!form.titulo) {
        setForm((f) => ({ ...f, titulo: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ') }))
      }
    }
  }

  const guardar = async (e) => {
    e.preventDefault()
    if (!form.modulo_id) return setError('Elige un módulo.')
    if (!form.titulo.trim()) return setError('El título es obligatorio.')
    const problema = validarArchivo(form.tipo, archivo)
    if (problema) return setError(problema)

    setGuardando(true)
    setError('')

    const subida = await subirArchivo(form.tipo, archivo)
    if (!subida.ok) {
      setGuardando(false)
      setError(subida.error)
      return
    }

    const { ok, error } = await crearRecurso({
      modulo_id: form.modulo_id,
      titulo: form.titulo.trim(),
      tipo: form.tipo,
      url_archivo: subida.data,
      descripcion: form.descripcion.trim(),
    })

    if (!ok) {
      await eliminarArchivoPorUrl(subida.data)
      setGuardando(false)
      setError(error)
      return
    }

    setGuardando(false)
    setExito(`Recurso "${form.titulo.trim()}" publicado.`)
    setForm({ ...FORM_VACIO, modulo_id: form.modulo_id, tipo: form.tipo })
    setArchivo(null)
    setClaveArchivo((k) => k + 1)
    cargarRecursos()
  }

  const eliminar = async (recurso) => {
    setError('')
    setExito('')
    const { ok, error } = await eliminarRecurso(recurso.id)
    if (!ok) {
      setError(error)
      return
    }
    await eliminarArchivoPorUrl(recurso.url_archivo)
    setExito(`Recurso "${recurso.titulo}" eliminado.`)
    cargarRecursos()
  }

  const sinModulos = modulos && modulos.length === 0

  return (
    <div>
      <TituloSeccion
        icono="fa-photo-film"
        titulo="Recursos"
        descripcion="Videos, PDFs e imágenes que verán las usuarias en cada módulo."
        accion={
          !formAbierto && !sinModulos && modulos && (
            <Boton onClick={abrirFormulario}>
              <i className="fa-solid fa-cloud-arrow-up"></i> Subir recurso
            </Boton>
          )
        }
      />

      <Alerta onCerrar={() => setError('')}>{error}</Alerta>
      <Alerta tipo="exito" onCerrar={() => setExito('')}>{exito}</Alerta>

      {sinModulos && (
        <Tarjeta className="mb-6">
          <Vacio icono="fa-layer-group" texto="Para subir recursos primero necesitas al menos un módulo." />
          <div className="text-center -mt-6 mb-4">
            <Boton onClick={() => irA('modulos')}>Crear módulo</Boton>
          </div>
        </Tarjeta>
      )}

      {formAbierto && modulos && (
        <Tarjeta className="mb-6">
          <h3 className="text-[#3d2233] font-semibold mb-4">Subir recurso</h3>
          <form onSubmit={guardar}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
              <Campo etiqueta="Módulo *">
                <select
                  className={claseCampo}
                  value={form.modulo_id}
                  onChange={(e) => setForm({ ...form, modulo_id: e.target.value })}
                >
                  {modulos.map((m) => (
                    <option key={m.id} value={m.id}>{m.titulo}</option>
                  ))}
                </select>
              </Campo>
              <Campo etiqueta="Tipo *">
                <div className="grid grid-cols-3 gap-2">
                  {TIPOS.map((t) => (
                    <button
                      type="button"
                      key={t.valor}
                      onClick={() => {
                        setForm({ ...form, tipo: t.valor })
                        setArchivo(null)
                        setClaveArchivo((k) => k + 1)
                        setError('')
                      }}
                      className={`py-3 rounded-xl text-sm font-medium transition border ${
                        form.tipo === t.valor
                          ? 'border-[#d63384] bg-[#FDE6F0] text-[#d63384]'
                          : 'border-pink-100 bg-[#fdf5f0] text-[#664455] hover:bg-[#FDE6F0]'
                      }`}
                    >
                      <i className={`fa-solid ${t.icono} mr-1.5`}></i>
                      {t.etiqueta}
                    </button>
                  ))}
                </div>
              </Campo>
            </div>

            <Campo etiqueta="Archivo *" ayuda={REGLAS_ARCHIVO[form.tipo].descripcion}>
              <input
                key={claveArchivo}
                type="file"
                accept={REGLAS_ARCHIVO[form.tipo].aceptar}
                onChange={(e) => elegirArchivo(e.target.files[0])}
                className="block w-full text-sm text-[#664455] file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-[#FDE6F0] file:text-[#d63384] file:font-semibold hover:file:bg-pink-200"
              />
            </Campo>

            <Campo etiqueta="Título *">
              <input
                className={claseCampo}
                value={form.titulo}
                onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                placeholder="Ej. Desayunos saludables en 5 minutos"
                maxLength={150}
              />
            </Campo>

            <Campo etiqueta="Descripción">
              <textarea
                className={`${claseCampo} min-h-20`}
                value={form.descripcion}
                onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                placeholder="¿Qué aprenderá la usuaria con este recurso?"
                maxLength={500}
              />
            </Campo>

            <div className="flex gap-3 mt-2">
              <Boton type="submit" disabled={guardando}>
                {guardando ? (
                  <><i className="fa-solid fa-spinner fa-spin"></i> Subiendo...</>
                ) : (
                  'Publicar'
                )}
              </Boton>
              <Boton type="button" variante="secundario" onClick={() => setFormAbierto(false)} disabled={guardando}>
                Cerrar
              </Boton>
            </div>
          </form>
        </Tarjeta>
      )}

      {modulos && modulos.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {[{ id: '', titulo: 'Todos' }, ...modulos].map((m) => (
            <button
              key={m.id || 'todos'}
              onClick={() => cambiarFiltro(m.id)}
              className={`px-3 py-1.5 rounded-full text-sm transition ${
                filtroModulo === m.id
                  ? 'bg-[#d63384] text-white font-semibold'
                  : 'bg-[#fdf5f0] text-[#664455] hover:bg-[#FDE6F0]'
              }`}
            >
              {m.titulo}
            </button>
          ))}
        </div>
      )}

      {!recursos && !error && <Cargando />}
      {recursos && recursos.length === 0 && !sinModulos && (
        <Tarjeta>
          <Vacio icono="fa-photo-film" texto="No hay recursos en esta sección todavía." />
        </Tarjeta>
      )}

      {recursos && recursos.length > 0 && (
        <div className="space-y-3">
          {recursos.map((r) => (
            <Tarjeta key={r.id} className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#FDE6F0] flex items-center justify-center shrink-0">
                <i className={`fa-solid ${ICONO_TIPO[r.tipo] || 'fa-file'} text-[#d63384] text-xl`}></i>
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="text-[#3d2233] font-semibold truncate">{r.titulo}</h3>
                <p className="text-[#9a7f8c] text-xs mt-0.5">
                  {r.modulos?.titulo || 'Sin módulo'} · {formatearFecha(r.fecha_creacion)}
                </p>
                {r.descripcion && <p className="text-[#664455] text-sm mt-1 line-clamp-2">{r.descripcion}</p>}
              </div>
              <div className="flex items-center gap-4 shrink-0">
                {r.url_archivo && (
                  <a
                    href={r.url_archivo}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#d63384] hover:underline text-sm inline-flex items-center gap-1.5"
                  >
                    <i className="fa-solid fa-arrow-up-right-from-square"></i> Ver
                  </a>
                )}
                <BotonEliminar onConfirmar={() => eliminar(r)} />
              </div>
            </Tarjeta>
          ))}
        </div>
      )}
    </div>
  )
}
