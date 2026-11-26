// Panel administrativo - mismo diseño que el resto de "Mujer en Acción"
// Ruta protegida: solo usuarias con rol 'administrador' en la tabla perfiles.

import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import LogoMies from '../assets/logoMies.png'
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
        // No se cierra la sesión: puede ser una usuaria registrada sin
        // contraseña (sesión anónima) y perdería su cuenta.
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
      <div className="min-h-screen flex items-center justify-center bg-[#fdf5f0]">
        <Cargando texto="Verificando acceso..." />
      </div>
    )
  }

  const { Componente } = seccionActual

  return (
    <div className="min-h-screen bg-[#fdf5f0] flex flex-col">
      {/* Encabezado: mismo estilo que la barra principal del sitio */}
      <header className="bg-white shadow-[0_2px_8px_rgba(0,0,0,0.08)] px-4 sm:px-[5%] py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <img src={LogoMies} alt="Logo Ministerio de Inclusión Económica y Social" className="h-10 sm:h-12 w-auto shrink-0" />
          <div className="min-w-0">
            <p className="font-black uppercase tracking-wide text-[#d63384] leading-tight text-base sm:text-xl truncate" style={{ fontFamily: "'Montserrat', 'Arial Black', sans-serif" }}>
              Mujer en Acción
            </p>
            <p className="text-[#664455] text-xs">Panel administrativo</p>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          <span className="hidden md:inline text-sm text-[#664455] truncate max-w-56" title={correo}>
            <i className="fa-solid fa-circle-user text-[#d63384] mr-1.5"></i>
            {correo}
          </span>
          <Link
            to="/"
            className="hidden sm:inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-[#d63384] border border-[#d63384] hover:bg-[#FDE6F0] transition"
          >
            <i className="fa-solid fa-house"></i> Ver sitio
          </Link>
          <button
            onClick={salir}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-bold text-white bg-[#d63384] hover:bg-[#b02a6d] transition"
          >
            <i className="fa-solid fa-right-from-bracket"></i>
            <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </header>

      <div className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 lg:py-8 lg:flex lg:gap-8">
        {/* Menú de secciones: lateral en escritorio, pestañas en móvil */}
        <nav className="lg:w-56 shrink-0 mb-6 lg:mb-0">
          <div className="flex lg:flex-col gap-2 overflow-x-auto pb-1 lg:sticky lg:top-6">
            {SECCIONES.map((s) => {
              const activa = seccionActual.id === s.id
              return (
                <button
                  key={s.id}
                  onClick={() => irA(s.id)}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition ${
                    activa
                      ? 'bg-[#d63384] text-white shadow-md'
                      : 'bg-white text-[#664455] border border-pink-100 hover:border-[#d63384] hover:text-[#d63384]'
                  }`}
                >
                  <i className={`fa-solid ${s.icono} w-4`}></i>
                  {s.etiqueta}
                </button>
              )
            })}
          </div>
        </nav>

        <main className="flex-1 min-w-0">
          <Componente irA={irA} />
        </main>
      </div>

      {/* Pie: mismo que las páginas internas del sitio */}
      <footer className="w-full px-4 py-5 bg-[#fdf5f0] border-t border-[#eee] text-center text-xs sm:text-[13px] text-[#664455]">
        <h4 className="text-[#d63384] font-bold text-sm mb-1.5">Mujer en Acción</h4>
        <p className="my-0.5">Proyecto de vinculación comunitaria - Instituto Superior Tecnológico Rumiñahui</p>
        <p className="my-0.5">Sistemas y Gestión de Datos y Estética Integral - 2026-2027</p>
      </footer>
    </div>
  )
}
