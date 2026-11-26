// Componentes visuales compartidos del panel administrativo.
// Paleta basada en LoginAdmin (diseño de Teo Valderrama):
// fondo #07152d / #0c1f42, tarjetas #13203f, acento cian #00E5FF,
// botón principal degradado #18d7f5 → #6d45f5, campos #f4f0c9.

import { useState } from 'react'

export function Tarjeta({ children, className = '' }) {
  return (
    <div className={`bg-[#13203f] rounded-2xl p-5 sm:p-6 shadow-[0_0_25px_rgba(0,255,255,0.08)] border border-white/5 ${className}`}>
      {children}
    </div>
  )
}

export function TituloSeccion({ icono, titulo, descripcion, accion }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-6">
      <div>
        <h2 className="text-white text-2xl font-bold flex items-center gap-3">
          <i className={`fa-solid ${icono} text-[#00E5FF]`}></i>
          {titulo}
        </h2>
        {descripcion && <p className="text-[#c9d1e2] text-sm mt-1">{descripcion}</p>}
      </div>
      {accion}
    </div>
  )
}

export function Boton({ children, variante = 'principal', className = '', ...props }) {
  const estilos = {
    principal:
      'text-white bg-gradient-to-r from-[#18d7f5] to-[#6d45f5] hover:shadow-[0_0_15px_rgba(0,255,255,0.4)]',
    secundario: 'text-[#c9d1e2] bg-white/5 hover:bg-white/10 border border-white/10',
    peligro: 'text-white bg-red-500/80 hover:bg-red-500',
  }
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm transition disabled:opacity-50 disabled:cursor-not-allowed ${estilos[variante]} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

export function Campo({ etiqueta, ayuda, children }) {
  return (
    <label className="block mb-4">
      <span className="block text-[#c9d1e2] text-sm font-medium mb-1.5">{etiqueta}</span>
      {children}
      {ayuda && <span className="block text-[#8a95b0] text-xs mt-1">{ayuda}</span>}
    </label>
  )
}

export function Alerta({ tipo = 'error', children, onCerrar }) {
  if (!children) return null
  const estilos =
    tipo === 'error'
      ? 'bg-red-100 text-red-600'
      : 'bg-emerald-100 text-emerald-700'
  return (
    <div className={`rounded-lg p-3 mb-4 text-sm flex items-start justify-between gap-3 ${estilos}`}>
      <span>{children}</span>
      {onCerrar && (
        <button onClick={onCerrar} className="opacity-60 hover:opacity-100" aria-label="Cerrar aviso">
          <i className="fa-solid fa-xmark"></i>
        </button>
      )}
    </div>
  )
}

export function Cargando({ texto = 'Cargando...' }) {
  return (
    <div className="flex items-center justify-center gap-3 py-12 text-[#c9d1e2]">
      <i className="fa-solid fa-spinner fa-spin text-[#00E5FF]"></i>
      {texto}
    </div>
  )
}

export function Vacio({ icono, texto }) {
  return (
    <div className="text-center py-12 text-[#8a95b0]">
      <i className={`fa-solid ${icono} text-4xl mb-3 block`}></i>
      <p>{texto}</p>
    </div>
  )
}

// Botón de eliminar con confirmación en dos pasos (sin ventanas emergentes)
export function BotonEliminar({ onConfirmar, etiqueta = 'Eliminar' }) {
  const [confirmando, setConfirmando] = useState(false)
  const [procesando, setProcesando] = useState(false)

  if (!confirmando) {
    return (
      <button
        onClick={() => setConfirmando(true)}
        className="text-red-300 hover:text-red-200 text-sm inline-flex items-center gap-1.5"
      >
        <i className="fa-solid fa-trash"></i> {etiqueta}
      </button>
    )
  }

  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <span className="text-[#c9d1e2]">¿Seguro?</span>
      <button
        disabled={procesando}
        onClick={async () => {
          setProcesando(true)
          await onConfirmar()
          setProcesando(false)
          setConfirmando(false)
        }}
        className="text-white bg-red-500/80 hover:bg-red-500 px-2.5 py-1 rounded-lg disabled:opacity-50"
      >
        {procesando ? 'Eliminando...' : 'Sí, eliminar'}
      </button>
      <button
        disabled={procesando}
        onClick={() => setConfirmando(false)}
        className="text-[#c9d1e2] hover:text-white px-2"
      >
        Cancelar
      </button>
    </span>
  )
}
