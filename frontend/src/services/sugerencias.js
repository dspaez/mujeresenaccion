import { supabase } from "../lib/supabaseClient";

// Listar sugerencias, las más recientes primero (solo administradoras, RLS)
export async function obtenerSugerencias() {
  try {
    const { data, error } = await supabase
      .from("sugerencias")
      .select("*")
      .order("fecha_envio", { ascending: false });
    if (error) return { ok: false, data: [], error: error.message };
    return { ok: true, data, error: null };
  } catch {
    return { ok: false, data: [], error: "No se pudieron cargar las sugerencias." };
  }
}

// Eliminar una sugerencia (solo administradoras, RLS)
export async function eliminarSugerencia(id) {
  try {
    const { error } = await supabase.from("sugerencias").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };
    return { ok: true, error: null };
  } catch {
    return { ok: false, error: "No se pudo eliminar la sugerencia." };
  }
}

export async function guardarSugerencia(nombre, correo, categoria, mensaje) {
  try {
    const { data, error } = await supabase
      .from("sugerencias")
      .insert([
        {
          nombre,
          correo,
          categoria,
          mensaje,
        },
      ]);

    if (error) {
      return {
        ok: false,
        error: error.message,
      };
    }

    return {
      ok: true,
      data,
    };
  } catch (e) {
    return {
      ok: false,
      error: "No se pudo guardar la sugerencia.",
    };
  }
}