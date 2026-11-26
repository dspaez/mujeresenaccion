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
