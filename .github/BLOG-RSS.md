# Publicar entradas y actualizar el RSS
1. Cree la página del artículo y vincúlela desde el índice del blog. Incluya una URL canónica HTTPS propia, un título (OG o encabezado h1), una descripción y, si se conoce, la fecha real en article:published_time.
2. Desde la raíz del repositorio ejecute python3 .github/scripts/build_blog_feed.py. La lista se extrae del índice, omite duplicados por URL canónica y ordena por fecha. Las fechas sin hora se normalizan a 00:00 UTC; si no hay fecha no se inventa.
3. Ejecute python3 .github/scripts/build_blog_feed.py --check. Incluya el XML actualizado en el mismo commit que el artículo y su enlace en el índice.
4. El despliegue publica /blog/feed.xml. Para un conector social, use el enlace canónico (GUID) como identificador y module la primera sincronización para no republicar entradas anteriores.
