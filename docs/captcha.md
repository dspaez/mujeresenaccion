# CAPTCHA (Cloudflare Turnstile)

**Estado: preparado, sin activar.**

El registro de usuarias no pide correo ni contraseña (inicio de sesión anónimo
de Supabase). Eso permite que un programa automático cree muchas cuentas
falsas. El CAPTCHA lo evita mostrando la casilla "no soy un robot", que las
personas pasan sin hacer nada.

Mientras no esté activo, la protección es el límite por defecto de Supabase
(registros anónimos por hora por IP).

## Cuándo activarlo

Si en **Panel → Resumen → Usuarias registradas** aparece un aumento que no
corresponde a usuarias reales.

## Qué hay en el código

- `frontend/src/components/Captcha.jsx`: el widget.
- `frontend/src/lib/captcha.js`: lee la clave pública `VITE_TURNSTILE_SITE_KEY`.
- Se muestra en `/registro`, `/login` y `/admin/login`, y el token se envía a
  Supabase en `frontend/src/services/auth.js`.
- **Sin `VITE_TURNSTILE_SITE_KEY` no se muestra nada** y todo funciona igual.

## Cómo activarlo (en este orden)

1. **Cloudflare:** en [dash.cloudflare.com](https://dash.cloudflare.com) →
   Turnstile → Add widget.
   - Hostnames: `mujeresenaccion.vercel.app` y `localhost`
   - Widget mode: Managed
   - Se obtienen dos claves: **Site Key** (pública) y **Secret Key** (secreta).
2. **Vercel:** agregar la variable `VITE_TURNSTILE_SITE_KEY` con la Site Key
   en Production, Preview y Development, y volver a desplegar.
3. **Comprobar** que el widget aparece en `/registro` y `/admin/login`.
4. **Supabase:** Authentication → Attack Protection → Enable CAPTCHA
   protection → Turnstile by Cloudflare → pegar la **Secret Key** → Save.

> ⚠️ No hacer el paso 4 antes que el 2: Supabase exige el CAPTCHA en **todos**
> los inicios de sesión. Si se activa sin el widget en el sitio, nadie
> (tampoco las administradoras) podrá entrar.

## Cómo desactivarlo

1. Supabase → Attack Protection → desactivar CAPTCHA protection.
2. Opcional: borrar `VITE_TURNSTILE_SITE_KEY` en Vercel y volver a desplegar.

Para desarrollo local se puede usar la clave pública de prueba de Cloudflare
`1x00000000000000000000AA` (siempre aprueba) en `frontend/.env.local`.
