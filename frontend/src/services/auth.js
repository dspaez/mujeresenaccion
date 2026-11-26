import { supabase } from '../lib/supabaseClient';
import { mensajeErrorCaptcha } from '../lib/captcha';

// Registrar una nueva usuaria
export async function registrarse(correo, password, nombre) {
  try {
    const { data, error } = await supabase.auth.signUp({
      email: correo,
      password: password,
      options: {
        data: { nombre },
      },
    });
    if (error) return { ok: false, data: null, error: error.message };
    return { ok: true, data, error: null };
  } catch (e) {
    return { ok: false, data: null, error: 'No se pudo completar el registro. Intenta de nuevo.' };
  }
}

// Registrar una usuaria solo con nombre y entidad, sin correo ni contraseña.
// Usa el inicio de sesión anónimo de Supabase: la cuenta queda guardada en
// este navegador. El perfil (nombre y entidad) lo crea un trigger en la BD
// (migración 007_registro_sin_contrasena.sql).
// captchaToken: token de Cloudflare Turnstile (obligatorio si el CAPTCHA está activo en Supabase)
export async function registrarConNombre(nombre, entidad, captchaToken) {
  try {
    const { data, error } = await supabase.auth.signInAnonymously({
      options: {
        data: { nombre, entidad },
        captchaToken: captchaToken || undefined,
      },
    });
    if (error) {
      const errorCaptcha = mensajeErrorCaptcha(error.message);
      if (errorCaptcha) return { ok: false, data: null, error: errorCaptcha };
      if (error.message?.toLowerCase().includes('anonymous sign-ins are disabled')) {
        return { ok: false, data: null, error: 'El registro no está disponible en este momento.' };
      }
      return { ok: false, data: null, error: error.message };
    }
    return { ok: true, data, error: null };
  } catch {
    return { ok: false, data: null, error: 'No se pudo completar el registro. Intenta de nuevo.' };
  }
}

// Obtener el perfil de la usuaria con sesión activa (nombre, entidad, rol)
export async function obtenerPerfilActual() {
  try {
    const { data: sesion } = await supabase.auth.getSession();
    const user = sesion?.session?.user;
    if (!user) return null;
    const { data } = await supabase
      .from('perfiles')
      .select('nombre, entidad, rol')
      .eq('id', user.id)
      .maybeSingle();
    return data ? { ...data, anonima: Boolean(user.is_anonymous) } : null;
  } catch {
    return null;
  }
}

// Iniciar sesión de administrador (RF-ADM-02)
// captchaToken: token de Cloudflare Turnstile (obligatorio si el CAPTCHA está activo en Supabase)
export async function iniciarSesion(correo, password, captchaToken) {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: correo,
      password: password,
      options: { captchaToken: captchaToken || undefined },
    });
    if (error) {
      return { ok: false, data: null, error: mensajeErrorCaptcha(error.message) || error.message };
    }
    return { ok: true, data, error: null };
  } catch (e) {
    return { ok: false, data: null, error: 'No se pudo iniciar sesión. Intenta de nuevo.' };
  }
}

// Cerrar la sesión del administrador
export async function cerrarSesion() {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) return { ok: false, data: null, error: error.message };
    return { ok: true, data: null, error: null };
  } catch (e) {
    return { ok: false, data: null, error: 'No se pudo cerrar sesión.' };
  }
}

// Obtener la sesión activa (si existe)
export async function obtenerSesion() {
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) return { ok: false, data: null, error: error.message };
    return { ok: true, data: data.session, error: null };
  } catch (e) {
    return { ok: false, data: null, error: 'No se pudo obtener la sesión.' };
  }
}

// Obtener el usuario actual
export async function obtenerUsuario() {
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error) return { ok: false, data: null, error: error.message };
    return { ok: true, data: data.user, error: null };
  } catch (e) {
    return { ok: false, data: null, error: 'No se pudo obtener el usuario.' };
  }
}

// Verificar si el usuario actual es ADMINISTRADOR (RF-ADM-02)
export async function esAdmin() {
  try {
    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;
    if (!user) return false;

    const { data, error } = await supabase
      .from('perfiles')
      .select('rol')
      .eq('id', user.id)
      .single();

    if (error || !data) return false;
    return data.rol === 'administrador';
  } catch (e) {
    return false;
  }
}

// Recuperación de contraseña - PASO 1: enviar correo (RF-ADM-04)
// El enlace del correo lleva de vuelta a la misma app (el puerto que
// configures como Site URL en Supabase, ej. http://localhost:5173).
export async function recuperarContrasena(correo) {
  try {
    const redirectTo = window.location.origin + '/restablecer-contrasena';
    const { error } = await supabase.auth.resetPasswordForEmail(correo, {
      redirectTo,
    });
    if (error) return { ok: false, data: null, error: error.message };
    return {
      ok: true,
      data: 'Te enviamos un correo con el enlace para restablecer tu contraseña.',
      error: null,
    };
  } catch (e) {
    return { ok: false, data: null, error: 'No se pudo enviar el correo de recuperación.' };
  }
}

// Recuperación de contraseña - PASO 2: guardar nueva clave (RF-ADM-04)
export async function actualizarContrasena(nuevaPassword) {
  try {
    const { data, error } = await supabase.auth.updateUser({
      password: nuevaPassword,
    });
    if (error) return { ok: false, data: null, error: error.message };
    return { ok: true, data, error: null };
  } catch (e) {
    return { ok: false, data: null, error: 'No se pudo actualizar la contraseña.' };
  }
}

// Suscribirse a los cambios de sesión. El callback recibe (sesion, evento).
// El "evento" sirve para detectar cuando el usuario llega desde el enlace
// de recuperación (evento === 'PASSWORD_RECOVERY').
export function onCambioAuth(callback) {
  const { data } = supabase.auth.onAuthStateChange((evento, sesion) => {
    callback(sesion, evento);
  });
  return data.subscription;
}
