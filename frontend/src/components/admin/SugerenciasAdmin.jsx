import { useEffect, useState } from 'react'
import { obtenerSugerencias, eliminarSugerencia } from '../../services/sugerencias'
import {
  Tarjeta, TituloSeccion, Alerta, Cargando, Vacio, BotonEliminar,
} from './ui'
import { claseCampo, formatearFecha } from './utilidades'

// Mismas categorías que el formulario público (pages/sugerencias.jsx)
const CATEGORIAS = ['Contenido', 'Diseño', 'Error Técnico', 'Nueva Funcionalidad', 'Otro']

export default function SugerenciasAdmin() {
  const [sugerencias, setSugerencias] = useState(null)
  const [error, setError] = useState('')
  const [categoria, setCategoria] = useState('')
  const [busqueda, setBusqueda] = useState('')

  useEffect(() => {
    obtenerSugerencias().then(({ ok, data, error }) => {
      if (ok) setSugerencias(data)
      else setError(error)
    })
  }, [])

  const eliminar = async (id) => {
    const { ok, error } = await eliminarSugerencia(id)
    if (!ok) {
      setError(error)
      return
    }
    setSugerencias((lista) => lista.filter((s) => s.id !== id))
  }

  const texto = busqueda.trim().toLowerCase()
  const filtradas = (sugerencias || []).filter(
    (s) =>
      (!categoria || s.categoria === categoria) &&
      (!texto || `${s.nombre} ${s.correo || ''} ${s.mensaje}`.toLowerCase().includes(texto)),
  )

  return (
    <div>
      <TituloSeccion
        icono="fa-envelope-open-text"
        titulo="Sugerencias"
        descripcion="Mensajes enviados desde el buzón de sugerencias."
      />

      <Alerta onCerrar={() => setError('')}>{error}</Alerta>

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <i className="fa-solid fa-magnifying-glass absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"></i>
          <input
            className={`${claseCampo} pl-11`}
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar por nombre, correo o mensaje"
          />
        </div>
        <select className={`${claseCampo} sm:w-56`} value={categoria} onChange={(e) => setCategoria(e.target.value)}>
          <option value="">Todas las categorías</option>
          {CATEGORIAS.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {!sugerencias && !error && <Cargando />}

      {sugerencias && filtradas.length === 0 && (
        <Tarjeta>
          <Vacio
            icono="fa-inbox"
            texto={sugerencias.length === 0 ? 'Aún no llegan sugerencias.' : 'Ninguna sugerencia coincide con el filtro.'}
          />
        </Tarjeta>
      )}

      {filtradas.length > 0 && (
        <>
          <p className="text-[#9a7f8c] text-sm mb-3">
            {filtradas.length} de {sugerencias.length} sugerencia{sugerencias.length === 1 ? '' : 's'}
          </p>
          <div className="space-y-3">
            {filtradas.map((s) => (
              <Tarjeta key={s.id}>
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-3">
                  <div className="min-w-0">
                    <p className="text-[#3d2233] font-semibold">{s.nombre}</p>
                    <p className="text-[#9a7f8c] text-xs mt-0.5">
                      {s.correo ? (
                        <a href={`mailto:${s.correo}`} className="text-[#d63384] hover:underline">{s.correo}</a>
                      ) : (
                        'Sin correo'
                      )}
                      {' · '}
                      {formatearFecha(s.fecha_envio)}
                    </p>
                  </div>
                  {s.categoria && (
                    <span className="self-start px-3 py-1 rounded-full bg-[#FDE6F0] text-[#d63384] text-xs font-medium shrink-0">
                      {s.categoria}
                    </span>
                  )}
                </div>
                <p className="text-[#664455] text-sm whitespace-pre-line leading-relaxed">{s.mensaje}</p>
                <div className="mt-4 text-right">
                  <BotonEliminar onConfirmar={() => eliminar(s.id)} />
                </div>
              </Tarjeta>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
