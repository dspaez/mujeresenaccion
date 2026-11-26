// Componentes visuales compartidos del panel administrativo.
// Paleta de la aplicación "Mujer en Acción":
// rosa principal #d63384 (hover #b02a6d), rosa suave #FDE6F0,
// fondo crema #fdf5f0, texto #664455, tarjetas blancas con borde rosa.

import { useState } from 'react'

export function Tarjeta({ children, className = '' }) {
  return (
    <div className={`bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-pink-100 ${className}`}>
      {children}
    </div>
  )
}

export function TituloSeccion({ icono, titulo, descripcion, accion }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-6">
      <div>
        <h2 className="text-[#d63384] text-2xl sm:text-3xl font-bold flex items-center gap-3">
          <i className={`fa-solid ${icono}`}></i>
          {titulo}
        </h2>
        {descripcion && <p className="text-[#664455] text-sm mt-1">{descripcion}</p>}
      </div>
      {accion}
    </div>
  )
}

export function Boton({ children, variante = 'principal', className = '', ...props }) {
  const estilos = {
    principal: 'text-white bg-[#d63384] hover:bg-[#b02a6d] shadow-md hover:shadow-lg',
    secundario: 'text-[#d63384] bg-white border border-[#d63384] hover:bg-[#FDE6F0]',
    peligro: 'text-white bg-red-500 hover:bg-red-600',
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
      <span className="block text-[#664455] text-sm font-semibold mb-1.5">{etiqueta}</span>
      {children}
      {ayuda && <span className="block text-[#9a7f8c] text-xs mt-1">{ayuda}</span>}
    </label>
  )
}

export function Alerta({ tipo = 'error', children, onCerrar }) {
  if (!children) return null
  const estilos =
    tipo === 'error'
      ? 'bg-red-50 text-red-600 border border-red-100'
      : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
  return (
    <div className={`rounded-xl p-3 mb-4 text-sm flex items-start justify-between gap-3 ${estilos}`}>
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
    <div className="flex items-center justify-center gap-3 py-12 text-[#664455]">
      <i className="fa-solid fa-spinner fa-spin text-[#d63384]"></i>
      {texto}
    </div>
  )
}

export function Vacio({ icono, texto }) {
  return (
    <div className="text-center py-12 text-[#9a7f8c]">
      <i className={`fa-solid ${icono} text-4xl mb-3 block text-pink-200`}></i>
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
        className="text-red-500 hover:text-red-600 text-sm font-medium inline-flex items-center gap-1.5"
      >
        <i className="fa-solid fa-trash"></i> {etiqueta}
      </button>
    )
  }

  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <span className="text-[#664455]">¿Seguro?</span>
      <button
        disabled={procesando}
        onClick={async () => {
          setProcesando(true)
          await onConfirmar()
          setProcesando(false)
          setConfirmando(false)
        }}
        className="text-white bg-red-500 hover:bg-red-600 px-2.5 py-1 rounded-lg disabled:opacity-50"
      >
        {procesando ? 'Eliminando...' : 'Sí, eliminar'}
      </button>
      <button
        disabled={procesando}
        onClick={() => setConfirmando(false)}
        className="text-[#664455] hover:text-[#d63384] px-2"
      >
        Cancelar
      </button>
    </span>
  )
}
