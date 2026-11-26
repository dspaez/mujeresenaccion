// Verificación "no soy un robot" (Cloudflare Turnstile).
// Si no hay clave configurada no se muestra nada y los formularios
// funcionan igual que antes.
//
// Uso:
//   const captchaRef = useRef(null)
//   <Captcha ref={captchaRef} onToken={setCaptchaToken} />
//   ...después de cada intento: captchaRef.current?.reset()
//   (cada token de Turnstile sirve para un solo intento)

import { Turnstile } from '@marsidev/react-turnstile'
import { TURNSTILE_SITE_KEY } from '../lib/captcha'

export default function Captcha({ ref, onToken, className = '' }) {
  if (!TURNSTILE_SITE_KEY) return null

  return (
    <div className={`flex justify-center ${className}`}>
      <Turnstile
        ref={ref}
        siteKey={TURNSTILE_SITE_KEY}
        options={{ language: 'es', theme: 'light', size: 'flexible' }}
        onSuccess={(token) => onToken(token)}
        onExpire={() => onToken('')}
        onError={() => onToken('')}
      />
    </div>
  )
}
