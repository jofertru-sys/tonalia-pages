# Vista previa de campañas (solo borradores)
Este flujo local no inicia sesión, no consulta redes, no publica, no llama a IA y no utiliza secretos.

- Para un tema sin publicar: python3 .github/scripts/social_preview.py --topic "Ejemplo de tema" --tiktok
- Para un artículo incluido en el RSS de la marca: python3 .github/scripts/social_preview.py --article "https://DOMINIO/blog/ruta-canónica/"

Guarde la salida JSON si desea revisar el borrador. Verifique la voz, los enlaces, el texto alternativo y los permisos de la imagen antes de publicar por fuera de esta herramienta. Para Instagram, complete la pieza según el brief; este comando no cambia el enlace de la biografía. TikTok es solo un guion visual opcional.

topic_draft_no_public_url es un tema sin enlace comercializable; feed_article_pending_review está en el feed local, pero todavía requiere comprobar HTTP 200, evaluar el texto y aprobar la publicación. already_present_at_setup significa que esa URL ya existía al inicializar: se permite previsualizar, pero la futura automatización debe omitirla (sin republicar el historial).

No regenere ni borre social_feed_baseline.json al actualizar RSS. Para un conector futuro, guarde de forma duradera y privada el resultado de cada publicación por marca + plataforma + URL canónica; use dedupe_key_suggestion como clave. Reserve la clave de forma atómica y consulte el estado del post antes de repetir un envío incierto. No marque los borradores como publicaciones. Solo genere desde RSS desplegado: RSS local no demuestra que una URL esté ya en línea.

El feed se actualiza por separado, siguiendo BLOG-RSS.md.
