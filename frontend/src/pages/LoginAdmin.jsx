// LoginAdmin - basado en diseño de Teo Valderramo, adaptado a la paleta de Mujer en Acción

import { useEffect, useRef, useState } from 'react'
import Captcha from '../components/Captcha'
import { captchaActivo, MENSAJE_CAPTCHA_PENDIENTE } from '../lib/captcha'
import { Link, useNavigate } from 'react-router-dom'
import LogoMies from '../assets/logoMies.png'
import { iniciarSesion, esAdmin, cerrarSesion, obtenerSesion } from '../services/auth'

export default function LoginAdmin() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ correo: '', password: '' })
  const [mostrarPassword, setMostrarPassword] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [captchaToken, setCaptchaToken] = useState('')
  const captchaRef = useRef(null)

  // Si ya hay una sesión de administradora abierta, ir directo al panel
  useEffect(() => {
    obtenerSesion().then(async ({ data: sesion }) => {
      if (sesion && (await esAdmin())) navigate('/admin', { replace: true })
    })
  }, [navigate])

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!form.correo || !form.password) {
      setError('Por favor, complete todos los campos.')
      return
    }

    if (captchaActivo && !captchaToken) {
      setError(MENSAJE_CAPTCHA_PENDIENTE)
      return
    }

    setCargando(true)
    setError('')

    const { ok, error: authError } = await iniciarSesion(form.correo, form.password, captchaToken)
    captchaRef.current?.reset()
    setCaptchaToken('')

    if (!ok) {
      setCargando(false)
      setError(authError || 'No se pudo iniciar sesión.')
      return
    }

    const esAdministradora = await esAdmin()
    setCargando(false)

    if (!esAdministradora) {
      await cerrarSesion()
      setError('Esta cuenta no tiene permisos de administrador.')
      return
    }

    navigate('/admin')
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10" style={{ backgroundColor: '#fdf5f0' }}>
      <div className="w-full max-w-[420px] bg-white rounded-2xl p-8 sm:p-10 text-center shadow-lg border border-pink-100">
        <img
          src={LogoMies}
          alt="Logo Ministerio de Inclusión Económica y Social"
          className="h-14 w-auto mx-auto mb-5"
        />

        <h1
          className="text-[#d63384] text-2xl sm:text-3xl font-black uppercase tracking-wide mb-1"
          style={{ fontFamily: "'Montserrat', 'Arial Black', sans-serif" }}
        >
          Mujer en Acción
        </h1>
        <p className="text-[#664455] text-sm mb-8">
          <i className="fa-solid fa-user-shield text-[#d63384] mr-1.5"></i>
          Acceso para administradoras
        </p>

        {error && (
          <div className="bg-red-50 text-red-600 border border-red-100 rounded-xl p-3 mb-5 text-sm text-left">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="text-left">
          <label className="block text-sm font-semibold text-[#664455] mb-1.5" htmlFor="correo">
            Correo electrónico
          </label>
          <div className="relative mb-5">
            <i className="fa-solid fa-envelope absolute left-4 top-1/2 -translate-y-1/2 text-[#d63384]/60"></i>
            <input
              id="correo"
              type="email"
              name="correo"
              value={form.correo}
              onChange={handleChange}
              placeholder="tucorreo@ejemplo.com"
              autoComplete="email"
              required
              className="w-full pl-11 pr-4 py-3 rounded-xl bg-white border border-pink-200 text-sm text-[#3d2233] outline-none focus:border-[#d63384] focus:ring-2 focus:ring-[#FDE6F0]"
            />
          </div>

          <label className="block text-sm font-semibold text-[#664455] mb-1.5" htmlFor="password">
            Contraseña
          </label>
          <div className="relative mb-6">
            <i className="fa-solid fa-lock absolute left-4 top-1/2 -translate-y-1/2 text-[#d63384]/60"></i>
            <input
              id="password"
              type={mostrarPassword ? 'text' : 'password'}
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="••••••••"
              autoComplete="current-password"
              required
              className="w-full pl-11 pr-11 py-3 rounded-xl bg-white border border-pink-200 text-sm text-[#3d2233] outline-none focus:border-[#d63384] focus:ring-2 focus:ring-[#FDE6F0]"
            />
            <button
              type="button"
              onClick={() => setMostrarPassword(!mostrarPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-[#9a7f8c] hover:text-[#d63384]"
              aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              <i className={`fa-solid ${mostrarPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
            </button>
          </div>

          <Captcha ref={captchaRef} onToken={setCaptchaToken} className="mb-5" />


          <button
            type="submit"
            disabled={cargando}
            className="w-full py-3 rounded-xl text-white text-base font-bold bg-[#d63384] hover:bg-[#b02a6d] shadow-md hover:shadow-lg transition disabled:opacity-50"
          >
            {cargando ? 'Ingresando...' : 'Iniciar sesión'}
          </button>
        </form>

        <Link to="/" className="inline-block mt-6 text-sm font-semibold text-[#d63384] hover:underline">
          ← Volver al inicio
        </Link>
      </div>
    </div>
  )
}
