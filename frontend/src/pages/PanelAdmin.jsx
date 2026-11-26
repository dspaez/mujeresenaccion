// Panel administrativo - continúa el diseño de LoginAdmin (Teo Valderrama)
// Ruta protegida: solo usuarias con rol 'administrador' en la tabla perfiles.

import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { obtenerSesion, esAdmin, cerrarSesion, onCambioAuth } from '../services/auth'
import ResumenAdmin from '../components/admin/ResumenAdmin'
import ModulosAdmin from '../components/admin/ModulosAdmin'
import RecursosAdmin from '../components/admin/RecursosAdmin'
import SugerenciasAdmin from '../components/admin/SugerenciasAdmin'
import { Cargando } from '../components/admin/ui'

const SECCIONES = [
  { id: 'resumen', etiqueta: 'Resumen', icono: 'fa-chart-line', Componente: ResumenAdmin },
  { id: 'modulos', etiqueta: 'Módulos', icono: 'fa-layer-group', Componente: ModulosAdmin },
  { id: 'recursos', etiqueta: 'Recursos', icono: 'fa-photo-film', Componente: RecursosAdmin },
  { id: 'sugerencias', etiqueta: 'Sugerencias', icono: 'fa-envelope-open-text', Componente: SugerenciasAdmin },
]

export default function PanelAdmin() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [correo, setCorreo] = useState('')
  const [verificando, setVerificando] = useState(true)

  const seccionActual = SECCIONES.find((s) => s.id === params.get('seccion')) || SECCIONES[0]
  const irA = (id) => setParams(id === 'resumen' ? {} : { seccion: id })

  // Verificar sesión y rol antes de mostrar el panel
  useEffect(() => {
    let activo = true
    const verificar = async () => {
      const { data: sesion } = await obtenerSesion()
      if (!sesion) {
        navigate('/admin/login', { replace: true })
        return
      }
      const admin = await esAdmin()
      if (!activo) return
      if (!admin) {
        await cerrarSesion()
        navigate('/admin/login', { replace: true })
        return
      }
      setCorreo(sesion.user?.email || '')
      setVerificando(false)
    }
    verificar()

    // Si la sesión se cierra (en esta u otra pestaña), volver al login
    const suscripcion = onCambioAuth((sesion, evento) => {
      if (evento === 'SIGNED_OUT' || !sesion) navigate('/admin/login', { replace: true })
    })

    return () => {
      activo = false
      suscripcion.unsubscribe()
    }
  }, [navigate])

  const salir = async () => {
    await cerrarSesion()
    navigate('/admin/login', { replace: true })
  }

  if (verificando) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#07152d] to-[#0c1f42]">
        <Cargando texto="Verificando acceso..." />
      </div>
    )
  }

  const { Componente } = seccionActual

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#07152d] to-[#0c1f42] lg:flex">
      {/* Barra lateral (escritorio) / superior (móvil) */}
      <aside className="lg:w-64 lg:min-h-screen bg-[#0a1834] border-b lg:border-b-0 lg:border-r border-white/5 lg:flex lg:flex-col shrink-0">
        <div className="flex items-center justify-between gap-3 px-5 py-4 lg:py-6">
          <div className="flex items-center gap-3">
            <svg viewBox="0 0 100 100" fill="#00E5FF" className="w-10 h-10 shrink-0" aria-hidden="true">
              <circle cx="50" cy="20" r="10" />
              <path d="M30 55c0-12 9-20 20-20s20 8 20 20v5H30z" />
              <path
                d="M70 35l15 5v15c0 12-8 22-15 25-7-3-15-13-15-25V40z"
                fill="none"
                stroke="#00E5FF"
                strokeWidth="4"
              />
            </svg>
            <div>
              <p className="text-white font-bold leading-tight">BellaForma</p>
              <p className="text-[#8a95b0] text-xs">Panel Administrativo</p>
            </div>
          </div>
          <button
            onClick={salir}
            className="lg:hidden text-[#c9d1e2] hover:text-white text-sm"
            aria-label="Cerrar sesión"
          >
            <i className="fa-solid fa-right-from-bracket"></i>
          </button>
        </div>

        <nav className="flex lg:flex-col gap-1 px-3 pb-3 lg:pb-0 overflow-x-auto">
          {SECCIONES.map((s) => (
            <button
              key={s.id}
              onClick={() => irA(s.id)}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm whitespace-nowrap transition ${
                seccionActual.id === s.id
                  ? 'bg-[#00E5FF]/10 text-white font-semibold shadow-[inset_3px_0_0_#00E5FF]'
                  : 'text-[#c9d1e2] hover:bg-white/5 hover:text-white'
              }`}
            >
              <i className={`fa-solid ${s.icono} w-4 ${seccionActual.id === s.id ? 'text-[#00E5FF]' : ''}`}></i>
              {s.etiqueta}
            </button>
          ))}
        </nav>

        <div className="hidden lg:block mt-auto p-5 border-t border-white/5">
          <p className="text-[#8a95b0] text-xs mb-1">Sesión iniciada como</p>
          <p className="text-white text-sm truncate mb-4" title={correo}>{correo}</p>
          <Link to="/" className="flex items-center gap-2 text-[#c9d1e2] hover:text-white text-sm mb-3">
            <i className="fa-solid fa-house w-4"></i> Ver sitio público
          </Link>
          <button onClick={salir} className="flex items-center gap-2 text-[#c9d1e2] hover:text-white text-sm">
            <i className="fa-solid fa-right-from-bracket w-4"></i> Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-4 sm:p-8">
        <div className="max-w-5xl mx-auto">
          <Componente irA={irA} />
        </div>
        <p className="text-center text-[#8a95b0] text-xs mt-12">© 2026 BellaForma · Mujer en Acción</p>
      </main>
    </div>
  )
}
