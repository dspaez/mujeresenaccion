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
