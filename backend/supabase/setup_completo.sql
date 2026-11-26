-- ============================================================
-- SETUP COMPLETO - Mujeres En Acción
-- Ejecutar UNA sola vez en Supabase > SQL Editor sobre un proyecto nuevo.
-- Crea tablas, vínculo perfiles<->auth.users, políticas RLS y buckets.
-- ============================================================

-- ---------- TABLAS ----------
-- perfiles.id es el mismo id del usuario de Supabase Auth (auth.uid()),
-- necesario para que las políticas RLS funcionen.
CREATE TABLE IF NOT EXISTS perfiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  correo TEXT UNIQUE NOT NULL,
  rol TEXT DEFAULT 'visitante' CHECK (rol IN ('administrador', 'visitante')),
  fecha_registro TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS modulos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo TEXT NOT NULL,
  descripcion TEXT,
  imagen_url TEXT,
  fecha_creacion TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS recursos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  modulo_id UUID REFERENCES modulos(id) ON DELETE CASCADE,
  titulo TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('video', 'pdf', 'imagen')),
  url_archivo TEXT,
  descripcion TEXT,
  fecha_creacion TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS visualizaciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recurso_id UUID REFERENCES recursos(id) ON DELETE CASCADE,
  usuario_id UUID REFERENCES perfiles(id) ON DELETE SET NULL,
  fecha_visualizacion TIMESTAMP DEFAULT NOW()
);

-- categoria: la usa el formulario de sugerencias del frontend.
CREATE TABLE IF NOT EXISTS sugerencias (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,
  correo TEXT,
  categoria TEXT,
  mensaje TEXT NOT NULL,
  fecha_envio TIMESTAMP DEFAULT NOW()
);

-- ---------- PERFIL AUTOMÁTICO AL REGISTRARSE ----------
CREATE OR REPLACE FUNCTION public.crear_perfil_nuevo_usuario()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.perfiles (id, nombre, correo)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nombre', split_part(NEW.email, '@', 1)),
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS al_crear_usuario ON auth.users;
CREATE TRIGGER al_crear_usuario
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.crear_perfil_nuevo_usuario();

-- ---------- POLÍTICAS RLS (copiadas de policies/) ----------

-- >>> policies/auth_policies.sql
-- ============================================================
-- SEGURIDAD: Función auxiliar y políticas de visualizaciones
-- Responsable: Anthony Cevallos
-- Proyecto: Mujeres En Acción
-- ============================================================

-- Función is_admin(): verifica si el usuario actual es administrador.
-- SECURITY DEFINER permite acceder a perfiles sin activar sus propias
-- políticas RLS, evitando recursión infinita.
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM perfiles
    WHERE id = auth.uid()
      AND rol = 'administrador'
  );
$$;

-- ============================================================
-- RLS: tabla visualizaciones
-- ============================================================

ALTER TABLE visualizaciones ENABLE ROW LEVEL SECURITY;

-- Los administradores pueden ver todas las visualizaciones
CREATE POLICY "admins_ven_todas_visualizaciones"
ON visualizaciones
FOR SELECT
TO authenticated
USING (is_admin());

-- Cada usuario ve únicamente sus propias visualizaciones
CREATE POLICY "usuarios_ven_sus_visualizaciones"
ON visualizaciones
FOR SELECT
TO authenticated
USING (usuario_id = auth.uid());

-- Un usuario autenticado puede registrar solo sus propias visualizaciones
CREATE POLICY "usuarios_registran_visualizaciones"
ON visualizaciones
FOR INSERT
TO authenticated
WITH CHECK (usuario_id = auth.uid());

-- Solo los administradores pueden eliminar registros de visualizaciones
CREATE POLICY "admins_eliminan_visualizaciones"
ON visualizaciones
FOR DELETE
TO authenticated
USING (is_admin());


-- >>> policies/modulos_policies.sql
-- ============================================================
-- SEGURIDAD RLS: tabla modulos
-- Responsable: Anthony Cevallos
-- Proyecto: Mujeres En Acción
-- ============================================================

ALTER TABLE modulos ENABLE ROW LEVEL SECURITY;

-- SELECT: cualquier usuario autenticado puede ver los módulos
CREATE POLICY "modulos_select"
ON modulos
FOR SELECT
TO authenticated
USING (true);

-- INSERT: solo los administradores pueden crear módulos
CREATE POLICY "modulos_insert"
ON modulos
FOR INSERT
TO authenticated
WITH CHECK (is_admin());

-- UPDATE: solo los administradores pueden editar módulos
CREATE POLICY "modulos_update"
ON modulos
FOR UPDATE
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- DELETE: solo los administradores pueden eliminar módulos
CREATE POLICY "modulos_delete"
ON modulos
FOR DELETE
TO authenticated
USING (is_admin());


-- >>> policies/perfiles_policies.sql
-- ============================================================
-- SEGURIDAD RLS: tabla perfiles
-- Responsable: Anthony Cevallos
-- Proyecto: Mujeres En Acción
-- Roles: 'administrador' | 'visitante'
-- ============================================================

ALTER TABLE perfiles ENABLE ROW LEVEL SECURITY;

-- SELECT: cada usuario ve su propio perfil; los admins ven todos
CREATE POLICY "perfiles_select"
ON perfiles
FOR SELECT
TO authenticated
USING (
  id = auth.uid()
  OR is_admin()
);

-- INSERT: un usuario puede crear únicamente su propio perfil (flujo de registro).
-- Los administradores pueden crear cualquier perfil.
CREATE POLICY "perfiles_insert"
ON perfiles
FOR INSERT
TO authenticated
WITH CHECK (
  id = auth.uid()
  OR is_admin()
);

-- UPDATE (visitante): puede editar su perfil pero NO cambiar su propio rol
CREATE POLICY "perfiles_update_propio"
ON perfiles
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (
  id = auth.uid()
  AND rol = (SELECT rol FROM perfiles WHERE id = auth.uid())
);

-- UPDATE (admin): puede editar cualquier perfil, incluyendo el campo rol
CREATE POLICY "perfiles_update_admin"
ON perfiles
FOR UPDATE
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- DELETE: solo los administradores pueden eliminar perfiles
CREATE POLICY "perfiles_delete"
ON perfiles
FOR DELETE
TO authenticated
USING (is_admin());


-- >>> policies/recursos_policies.sql
-- ============================================================
-- SEGURIDAD RLS: tabla recursos
-- Responsable: Anthony Cevallos
-- Proyecto: Mujeres En Acción
-- ============================================================

ALTER TABLE recursos ENABLE ROW LEVEL SECURITY;

-- SELECT: cualquier usuario autenticado puede ver los recursos
CREATE POLICY "recursos_select"
ON recursos
FOR SELECT
TO authenticated
USING (true);

-- INSERT: solo los administradores pueden agregar recursos
CREATE POLICY "recursos_insert"
ON recursos
FOR INSERT
TO authenticated
WITH CHECK (is_admin());

-- UPDATE: solo los administradores pueden editar recursos
CREATE POLICY "recursos_update"
ON recursos
FOR UPDATE
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- DELETE: solo los administradores pueden eliminar recursos
CREATE POLICY "recursos_delete"
ON recursos
FOR DELETE
TO authenticated
USING (is_admin());


-- >>> policies/sugerencias_policies.sql
-- ============================================================
-- SEGURIDAD RLS: tabla sugerencias
-- Responsable: Anthony Cevallos
-- Proyecto: Mujeres En Acción
-- ============================================================

ALTER TABLE sugerencias ENABLE ROW LEVEL SECURITY;

-- SELECT: solo los administradores pueden leer las sugerencias recibidas
CREATE POLICY "sugerencias_select"
ON sugerencias
FOR SELECT
TO authenticated
USING (is_admin());

-- INSERT (autenticados): usuarios con sesión pueden enviar sugerencias
CREATE POLICY "sugerencias_insert_autenticados"
ON sugerencias
FOR INSERT
TO authenticated
WITH CHECK (true);

-- INSERT (anónimos): visitantes sin cuenta también pueden enviar sugerencias
CREATE POLICY "sugerencias_insert_anonimos"
ON sugerencias
FOR INSERT
TO anon
WITH CHECK (true);

-- UPDATE: solo los administradores pueden modificar sugerencias
CREATE POLICY "sugerencias_update"
ON sugerencias
FOR UPDATE
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- DELETE: solo los administradores pueden eliminar sugerencias
CREATE POLICY "sugerencias_delete"
ON sugerencias
FOR DELETE
TO authenticated
USING (is_admin());


-- ---------- STORAGE: BUCKETS ----------
INSERT INTO storage.buckets (id, name, public) VALUES
  ('videos', 'videos', true),
  ('pdfs', 'pdfs', true),
  ('imagenes', 'imagenes', true)
ON CONFLICT (id) DO NOTHING;

-- Lectura pública; solo administradoras suben, editan o borran.
CREATE POLICY "storage_lectura_publica"
ON storage.objects FOR SELECT
USING (bucket_id IN ('videos', 'pdfs', 'imagenes'));

CREATE POLICY "storage_admin_sube"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id IN ('videos', 'pdfs', 'imagenes') AND public.is_admin());

CREATE POLICY "storage_admin_edita"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id IN ('videos', 'pdfs', 'imagenes') AND public.is_admin());

CREATE POLICY "storage_admin_borra"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id IN ('videos', 'pdfs', 'imagenes') AND public.is_admin());

-- ---------- MIGRACIÓN 006 (copiada de migrations/) ----------
-- ============================================================
-- 006: Módulos conectados al sitio público
-- - slug: identifica la página pública de cada módulo (/modulo/:slug)
-- - orden: posición en el listado de módulos
-- - Lectura pública de módulos y recursos (api-contract: "Acceso: Público")
-- - Visualizaciones anónimas para las métricas del panel
-- Se puede ejecutar más de una vez sin errores.
-- ============================================================

ALTER TABLE modulos ADD COLUMN IF NOT EXISTS slug TEXT UNIQUE;
ALTER TABLE modulos ADD COLUMN IF NOT EXISTS orden INT DEFAULT 0;

-- Módulos que ya existían como páginas fijas del sitio
INSERT INTO modulos (slug, orden, titulo, descripcion, imagen_url) VALUES
  ('nutricion', 1, 'Nutrición',
   'Videos, PDFs y consejos sobre alimentación saludable para cuidadoras.',
   'https://i.pinimg.com/736x/55/75/bd/5575bdff9449f1ddaa3d01f4412ef736.jpg'),
  ('imagen-personal', 2, 'Imagen Personal',
   'Aprende hábitos de higiene, presentación personal y autoestima para fortalecer tu imagen.',
   'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ49o9KqO7h-imlR2Xg28tSI3vEMWY32iXv8Q&s'),
  ('cuidado-piel', 3, 'Cuidado de la Piel',
   'Aprende a identificar tu tipo de piel, crear rutinas de cuidado diario y prevenir trastornos cutáneos.',
   'https://img.magnific.com/vector-premium/nina-lavando-cara-limpieza-piel-tratamientos-belleza-piel-procedimiento-cosmetico-cuidado-piel-icono-vector_939711-7887.jpg?semt=ais_hybrid&w=740&q=80'),
  ('comunicacion-asertiva', 4, 'Comunicación Asertiva',
   'Aprende técnicas de comunicación efectiva, seguridad personal e interacción social.',
   'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSQOFAVAdxQYgiNQFyzi0NSMDDbMEAe9-UZucZ5MmaySmuzLv49Ojj__LY&s=10')
ON CONFLICT (slug) DO NOTHING;

-- Visitantes sin sesión pueden ver módulos y recursos
DROP POLICY IF EXISTS "modulos_select_publico" ON modulos;
CREATE POLICY "modulos_select_publico"
ON modulos
FOR SELECT
TO anon
USING (true);

DROP POLICY IF EXISTS "recursos_select_publico" ON recursos;
CREATE POLICY "recursos_select_publico"
ON recursos
FOR SELECT
TO anon
USING (true);

-- Visitantes sin sesión registran visualizaciones anónimas (sin usuario)
DROP POLICY IF EXISTS "visitantes_registran_visualizaciones" ON visualizaciones;
CREATE POLICY "visitantes_registran_visualizaciones"
ON visualizaciones
FOR INSERT
TO anon
WITH CHECK (usuario_id IS NULL);

-- ---------- MIGRACIÓN 007 (copiada de migrations/) ----------
-- ============================================================
-- 007: Registro de usuarias solo con nombre y entidad
-- El formulario /registro usa el inicio de sesión anónimo de Supabase
-- (Authentication > Sign In / Providers > "Allow anonymous sign-ins").
-- Esas cuentas no tienen correo, así que:
-- - perfiles.correo pasa a ser opcional (sigue siendo único si existe)
-- - se agrega perfiles.entidad
-- - el perfil se crea con nombre y entidad tomados del registro
-- Se puede ejecutar más de una vez sin errores.
-- ============================================================

ALTER TABLE perfiles ALTER COLUMN correo DROP NOT NULL;
ALTER TABLE perfiles ADD COLUMN IF NOT EXISTS entidad TEXT;

CREATE OR REPLACE FUNCTION public.crear_perfil_nuevo_usuario()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.perfiles (id, nombre, correo, entidad)
  VALUES (
    NEW.id,
    COALESCE(
      NULLIF(TRIM(NEW.raw_user_meta_data->>'nombre'), ''),
      split_part(NEW.email, '@', 1),
      'Usuaria'
    ),
    NEW.email,
    NULLIF(TRIM(NEW.raw_user_meta_data->>'entidad'), '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- ---------- CREAR UNA ADMINISTRADORA ----------
-- 1) Crea el usuario en Authentication > Users > Add user (con correo y contraseña).
-- 2) Luego ejecuta (cambiando el correo):
-- UPDATE perfiles SET rol = 'administrador' WHERE correo = 'tu-correo@ejemplo.com';
