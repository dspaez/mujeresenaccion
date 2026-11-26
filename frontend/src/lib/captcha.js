// CAPTCHA de Cloudflare Turnstile para los formularios de acceso.
// La clave pública (site key) se configura en la variable VITE_TURNSTILE_SITE_KEY.
// La clave secreta NO va aquí: se pega en Supabase >
// Authentication > Attack Protection > Enable CAPTCHA protection.
//
// Importante: cuando el CAPTCHA está activo en Supabase, TODOS los inicios de
// sesión y registros lo exigen (registro, login de usuarias y de administradoras).

export const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || ''

export const captchaActivo = Boolean(TURNSTILE_SITE_KEY)

export const MENSAJE_CAPTCHA_PENDIENTE = 'Espera un momento mientras verificamos que eres una persona.'

// Traduce los errores de CAPTCHA que devuelve Supabase
export function mensajeErrorCaptcha(mensaje = '') {
  if (mensaje.toLowerCase().includes('captcha')) {
    return 'No pudimos verificar que eres una persona. Intenta de nuevo.'
  }
  return null
}
