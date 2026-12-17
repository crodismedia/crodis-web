# Centro de control SEO del Editor V4

- Registro append-only en Supabase (RLS de administrador, actor y fecha generados por DB, sin modificación o borrado por el cliente); vista de último estado con security_invoker.
- Datos iniciales: inventario de 727 URL del informe 15/12, 79 noindex de OpenSEO. Las cifras GSC del 14/12 son referencias; importar CSV de cada motivo, no inventar URL ni asumir cobertura completa.
- Auditoría HTTP de hasta 500 URL por bloque, grupos de 4, persistencia por grupo. Ejecutar en producción con sesión administrativa y pestaña abierta. No se inicia auditoría OpenSEO ni se solicitan indexaciones automáticamente. La validación de canonical es técnica, no prueba equivalencia semántica. Las bajas/inactivos no se reactivan sin evidencia. No se cambian fichas ni etiquetas SEO desde este panel.
- Comparación de dos auditorías guardadas completas por tipo y URL; las ausencias no prueban resolución si cambia cobertura; exportación y registro de nuevas incidencias agrupadas por URL. Los informes originales permanecen en OpenSEO.
- CSV UTF-8/TSV con columna URL o Página, fecha de último rastreo opcional. Exportación de registro e historial por URL. Para informes XLSX, usar exportación CSV de Search Console.
- Pruebas: `node --test scripts/test-seo-control.mjs`; el build de Vercel valida sintaxis y casos principales. Comprobación interactiva de extremo a extremo requiere sesión de administrador.
