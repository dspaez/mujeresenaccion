import { useEffect, useState } from 'react'
import { obtenerResumen } from '../../services/metricas'
import { Tarjeta, TituloSeccion, Alerta, Cargando, Vacio } from './ui'

const ICONO_TIPO = { video: 'fa-circle-play', pdf: 'fa-file-pdf', imagen: 'fa-image' }

function Indicador({ icono, valor, etiqueta }) {
  return (
    <Tarjeta className="flex items-center gap-4">
      <div className="w-12 h-12 rounded-xl bg-[#FDE6F0] flex items-center justify-center shrink-0">
        <i className={`fa-solid ${icono} text-[#d63384] text-xl`}></i>
      </div>
      <div>
        <p className="text-[#3d2233] text-3xl font-bold leading-none">{valor}</p>
        <p className="text-[#664455] text-sm mt-1">{etiqueta}</p>
      </div>
    </Tarjeta>
  )
}

export default function ResumenAdmin({ irA }) {
  const [resumen, setResumen] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    obtenerResumen().then(({ ok, data, error }) => {
      if (ok) setResumen(data)
      else setError(error)
    })
  }, [])

  return (
    <div>
      <TituloSeccion
        icono="fa-chart-line"
        titulo="Resumen"
        descripcion="Estadísticas de uso de la plataforma."
      />

      <Alerta>{error}</Alerta>
      {!resumen && !error && <Cargando />}

      {resumen && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 mb-6">
            <Indicador icono="fa-user-group" valor={resumen.totalUsuarias} etiqueta="Usuarias registradas" />
            <Indicador icono="fa-eye" valor={resumen.totalVistas} etiqueta="Visualizaciones" />
            <Indicador icono="fa-layer-group" valor={resumen.totalModulos} etiqueta="Módulos" />
            <Indicador icono="fa-photo-film" valor={resumen.totalRecursos} etiqueta="Recursos" />
            <Indicador icono="fa-envelope-open-text" valor={resumen.totalSugerencias} etiqueta="Sugerencias" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Tarjeta className="lg:col-span-2">
              <h3 className="text-[#3d2233] font-semibold mb-4">Recursos más vistos</h3>
              {resumen.recursosPopulares.length === 0 ? (
                <Vacio icono="fa-chart-simple" texto="Aún no hay visualizaciones registradas." />
              ) : (
                <ol className="space-y-3">
                  {resumen.recursosPopulares.map((r, i) => {
                    const maximo = resumen.recursosPopulares[0].vistas
                    return (
                      <li key={r.id}>
                        <div className="flex items-center justify-between gap-3 text-sm mb-1">
                          <span className="text-[#3d2233] truncate">
                            <span className="text-[#9a7f8c] mr-2">{i + 1}.</span>
                            <i className={`fa-solid ${ICONO_TIPO[r.tipo] || 'fa-file'} text-[#d63384] mr-2`}></i>
                            {r.titulo}
                            {r.modulo && <span className="text-[#9a7f8c]"> · {r.modulo}</span>}
                          </span>
                          <span className="text-[#664455] shrink-0">{r.vistas}</span>
                        </div>
                        <div className="h-2 rounded-full bg-[#fdf5f0]">
                          <div
                            className="h-2 rounded-full bg-gradient-to-r from-[#d63384] to-[#e75a9f]"
                            style={{ width: `${(r.vistas / maximo) * 100}%` }}
                          ></div>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              )}
            </Tarjeta>

            <Tarjeta>
              <h3 className="text-[#3d2233] font-semibold mb-4">Accesos rápidos</h3>
              <div className="space-y-2">
                {[
                  ['recursos', 'fa-cloud-arrow-up', 'Subir un recurso'],
                  ['modulos', 'fa-layer-group', 'Gestionar módulos'],
                  ['sugerencias', 'fa-envelope-open-text', 'Leer sugerencias'],
                ].map(([seccion, icono, texto]) => (
                  <button
                    key={seccion}
                    onClick={() => irA(seccion)}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-[#fdf5f0] hover:bg-[#FDE6F0] text-[#664455] hover:text-[#d63384] text-sm text-left transition"
                  >
                    <i className={`fa-solid ${icono} text-[#d63384] w-5`}></i>
                    {texto}
                    <i className="fa-solid fa-chevron-right ml-auto text-xs opacity-50"></i>
                  </button>
                ))}
              </div>
            </Tarjeta>
          </div>
        </>
      )}
    </div>
  )
}
