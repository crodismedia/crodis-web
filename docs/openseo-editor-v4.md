# OpenSEO en Editor V4
Integración de solo lectura. El navegador envía únicamente su sesión administrativa de Supabase a /api/seo-audit (source: openseo). El servidor comprueba es_administrador antes de llamar a OpenSEO.

## Activación
1. En https://app.openseo.so/settings crear una clave API/MCP. No reutilizar ni compartir el token de ChatGPT.
2. En Vercel, configurar OPENSEO_API_KEY como variable sensible de servidor para el entorno correspondiente. No añadirla a GitHub, al APK ni al cliente.
3. Desplegar esta rama en Preview y probar con una sesión de administrador. Sin clave debe responder 503; sin sesión 401; no administrador 403.
4. Abrir pages/admin-editor-v4.html, sincronizar y comprobar fecha, páginas, conteo, filtros y paginación con OpenSEO. Comprobar también en Android.
5. Tras validar, integrar en main.

Servidor documentado: https://www.openseo.so/docs/mcp. Solo se permite list_site_audits y get_audit_issues; no se inician auditorías ni se solicitan operaciones con créditos. Se consulta la última auditoría completada y se fija su ID para paginar. Los datos pueden estar desactualizados. Las etiquetas noindex y canonical no se modifican. Las correcciones requieren revisión independiente.

Pendiente de prueba real con una clave propia de Vercel. No hay sincronización programada ni publicación automática de arreglos.

Se reutiliza la función SEO existente; el auxiliar en lib/ conserva su propia comprobación administrativa adicional.

## Clasificación de noindex
Se distinguen los formularios de solicitud de pieza de los 79 desguaces verificados en el sitemap del 17/12/2026. Solo un aviso informativo noindex-page con URL exacta de ese formulario y slug autorizado se considera justificado. Otros noindex permanecen por revisar. El recuento cubre el filtro completo, no solo el bloque visible. Si no puede verificarse el total de exclusiones, se indica que no está disponible. Se mantienen los avisos originales, la paginación y la autenticación; no se modifican etiquetas de indexación ni se inician rastreos. Los nuevos desguaces requieren revisar la lista autorizada.
