#!/usr/bin/env python3
"""Prepare, but never send, a social campaign from a topic or the local RSS."""
import argparse
import hashlib
import json
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree

BRANDS = {
    "tonalia.lat": {
        "name": "TonalIA",
        "topic_angle": "Qué resuelve, cuándo vale la pena y cómo llevarlo a un flujo real.",
        "article_angle": "Tecnología e IA aplicada sin perder de vista el trabajo real.",
        "visual": "Fondo oscuro, líneas finas y acento cian; una idea por lámina.",
        "tag": "#TonalIA",
    },
    "nahualia.lat": {
        "name": "NahualIA",
        "topic_angle": "Qué puedes observar y qué pregunta te sirve para empezar.",
        "article_angle": "Exploración simbólica y reflexión, sin promesas predictivas.",
        "visual": "Fondo nocturno, constelaciones geométricas y acento violeta; ilustración original.",
        "tag": "#NahualIA",
    },
}
BASELINE = "social_feed_baseline.json"

def short(value, limit):
    value = " ".join(value.split())
    if len(value) <= limit:
        return value
    prefix = value[:limit - 1].rsplit(" ", 1)[0]
    return ((prefix if len(prefix) >= limit // 2 else value[:limit-1]).rstrip() + "…")

def feed_at(repo):
    candidates = (repo / "public/blog/feed.xml", repo / "blog/feed.xml")
    return next((p for p in candidates if p.is_file()), candidates[0])

def read_feed(path):
    root = ElementTree.parse(path).getroot()
    assert root.tag == "rss", "El origen local debe ser RSS."
    home = root.findtext("channel/link")
    domain = urlsplit(home).netloc if home else ""
    if domain not in BRANDS:
        raise ValueError("Dominio de feed inesperado.")
    entries = {}
    for node in root.findall("channel/item"):
        url = node.findtext("link")
        guid = node.findtext("guid")
        title = node.findtext("title")
        description = node.findtext("description")
        if not (url and guid == url and title and description):
            raise ValueError("Cada entrada requiere título, resumen y enlace canónico como GUID.")
        parts = urlsplit(url)
        if parts.scheme != "https" or parts.netloc != domain or not parts.path.startswith("/blog/") or parts.query or parts.fragment:
            raise ValueError(f"URL no canónica en RSS: {url}")
        if guid in entries:
            raise ValueError(f"GUID duplicado: {guid}")
        entries[url] = {"title": title, "description": description}
    return domain, entries

def key(domain, network, canonical):
    return hashlib.sha256(f"{domain}\n{network}\n{canonical}".encode()).hexdigest()

def preview(domain, entries, baseline, *, topic=None, article=None, tiktok=False):
    if not (bool(topic) ^ bool(article)):
        raise ValueError("Usa exactamente un tema o un artículo.")
    if article and article not in entries:
        raise ValueError("El artículo no aparece con esa URL exacta en el RSS local. No es elegible.")
    brand = BRANDS[domain]
    url = article
    if url:
        record = entries[url]
        title, angle = record["title"], short(record["description"], 260)
        status = "already_present_at_setup" if url in baseline else "feed_article_pending_review"
    else:
        title, angle = short(topic, 130), brand["topic_angle"]
        status = "topic_draft_no_public_url"
    action = "Lee la guía completa:" if domain == "nahualia.lat" else "Lee el artículo completo:"
    facebook = f"{title}\n\n{angle}\n\n{action} {url}" if url else f"{title}\n\n{angle}"
    instagram = f"{title}\n\n{angle}\n\n{brand['tag']}"
    if url:
        instagram = instagram.replace(f"\n\n{brand['tag']}", f"\n\nGuarda esta guía para volver a consultarla. {brand['tag']}")
    # Keep the complete literal X draft within 280, without assuming any URL-shortener allowance.
    x_suffix = f" {url}" if url else ""
    x = short(f"{title} · {angle}", max(26, 280 - len(x_suffix))) + x_suffix
    if len(x) > 280:
        raise ValueError("La URL es demasiado larga para un borrador de X.")
    networks = {
        "facebook": {"text": facebook, "link": url},
        "instagram": {"caption": instagram, "image_brief": {"format": "1080 × 1350", "headline": short(title, 72), "direction": brand["visual"], "alt_text_brief": "Describe lo visible en la imagen publicada, sin repetir todo el pie."}},
        "x": {"text": x, "link": url},
    }
    if tiktok:
        networks["tiktok"] = {
            "format": "9:16; 20–30 s; subtítulos",
            "storyboard": [
                {"seconds": "0–4", "shot": "Texto grande sobre visual propio", "voice": short(title, 90)},
                {"seconds": "4–19", "shot": "Un ejemplo concreto; sin introducir afirmaciones no verificadas", "voice_brief": angle},
                {"seconds": "19–26", "shot": "Cierre con la marca, sin llamada a un enlace no configurado", "voice": "¿Qué parte te gustaría explorar primero?"},
            ],
        }
    if url:
        for network, item in networks.items():
            item["dedupe_key_suggestion"] = key(domain, network, url)
    return {
        "brand": brand["name"],
        "mode": "dry_run_only",
        "status": status,
        "canonical_url": url,
        "publication_allowed_by_this_script": False,
        "networks": networks,
    }

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    inputs = parser.add_mutually_exclusive_group(required=True)
    inputs.add_argument("--topic", help="Tema todavía sin URL pública")
    inputs.add_argument("--article", help="URL canónica exacta ya presente en el RSS")
    inputs.add_argument("--init-baseline", action="store_true", help="Registra una sola vez el contenido histórico; no postea")
    parser.add_argument("--tiktok", action="store_true")
    args = parser.parse_args()
    script = Path(__file__).resolve()
    repo = script.parents[2]
    domain, entries = read_feed(feed_at(repo))
    baseline_path = script.parent / BASELINE
    if args.init_baseline:
        with baseline_path.open("x", encoding="utf-8") as target:
            json.dump({"domain": domain, "excluded_history": sorted(entries)}, target, ensure_ascii=False, indent=2)
            target.write("\n")
        print(f"Base histórica inicializada: {len(entries)} URL(s).")
        return
    baseline = json.loads(baseline_path.read_text(encoding="utf-8"))
    if baseline["domain"] != domain:
        raise ValueError("La base histórica no pertenece al dominio del feed.")
    if args.topic is not None and not args.topic.strip():
        parser.error("El tema no puede estar vacío.")
    print(json.dumps(preview(domain, entries, baseline["excluded_history"], topic=args.topic, article=args.article, tiktok=args.tiktok), ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()
