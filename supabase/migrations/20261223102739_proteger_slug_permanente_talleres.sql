CREATE OR REPLACE FUNCTION public.preparar_slug_taller()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
    -- La URL asignada al taller es permanente, también al editar nombre o municipio.
    IF TG_OP = 'UPDATE' THEN
        IF nullif(btrim(coalesce(OLD.slug, '')), '') IS NOT NULL
           AND NEW.slug IS DISTINCT FROM OLD.slug THEN
            RAISE EXCEPTION 'URL permanente: no se permite modificar el slug de un taller existente (id %)', OLD.id
                USING ERRCODE = '23514';
        END IF;
    END IF;
    -- Los talleres nuevos y registros históricos sin slug pueden recibir uno.
    IF nullif(btrim(coalesce(NEW.slug, '')), '') IS NULL THEN
        NEW.slug := public.directorio_slug(concat_ws('-', coalesce(NEW.nombre, 'taller'), coalesce(NEW.ciudad, ''))) || '-' || left(NEW.id::text, 8);
    END IF;
    RETURN NEW;
END;
$function$;

CREATE TEMP TABLE test_slug_permanente (id uuid primary key default gen_random_uuid(), nombre text, ciudad text, slug text, telefono text) ON COMMIT DROP;
CREATE TRIGGER test_slug_guard BEFORE INSERT OR UPDATE OF nombre, ciudad, slug ON test_slug_permanente FOR EACH ROW EXECUTE FUNCTION public.preparar_slug_taller();
DO $test$
DECLARE v_id uuid; v_slug text; v_actual text; v_new text;
BEGIN
  INSERT INTO test_slug_permanente(nombre,ciudad) VALUES ('Prueba','Valencia') RETURNING id,slug INTO v_id,v_slug;
  IF v_slug IS NULL OR v_slug = '' THEN RAISE EXCEPTION 'No se genera slug de alta'; END IF;
  UPDATE test_slug_permanente SET nombre='Nombre cambiado',ciudad='Silla' WHERE id=v_id RETURNING slug INTO v_actual;
  IF v_actual IS DISTINCT FROM v_slug THEN RAISE EXCEPTION 'El slug cambió al editar nombre o ciudad'; END IF;
  UPDATE test_slug_permanente SET telefono='123' WHERE id=v_id RETURNING slug INTO v_actual;
  IF v_actual IS DISTINCT FROM v_slug THEN RAISE EXCEPTION 'El slug cambió al editar teléfono'; END IF;
  BEGIN
    UPDATE test_slug_permanente SET slug='otra-url' WHERE id=v_id;
    RAISE EXCEPTION 'Se permitió cambiar el slug';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    UPDATE test_slug_permanente SET slug=NULL WHERE id=v_id;
    RAISE EXCEPTION 'Se permitió borrar el slug';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  SELECT slug INTO v_actual FROM test_slug_permanente WHERE id=v_id;
  IF v_actual IS DISTINCT FROM v_slug THEN RAISE EXCEPTION 'El slug no se conservó'; END IF;
  INSERT INTO test_slug_permanente(nombre,ciudad,slug) VALUES ('Otro','Alicante','url-nueva') RETURNING slug INTO v_new;
  IF v_new IS DISTINCT FROM 'url-nueva' THEN RAISE EXCEPTION 'Alta con slug explícito no funciona'; END IF;
END;
$test$;
DROP TABLE test_slug_permanente;
