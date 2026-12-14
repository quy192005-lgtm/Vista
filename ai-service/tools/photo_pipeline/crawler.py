"""
VISTA Multi-Source Photo Crawler Module
Searches authentic photography using:
1. Wikimedia Commons API (Landmarks, Culture, Heritage, Beaches, Natural Landscapes)
2. Search Engine Crawler (Food, Cafes, Restaurants, Stays, Local POIs)
Zero-cost, zero-card, 100% open access.
"""

import re
import ssl
import json
import unicodedata
import urllib.parse
import urllib.request
from typing import Optional, Dict, Any, List
from urllib.parse import urlparse

SSL_CTX = ssl._create_unverified_context()
USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"

BLOCKED_DOMAINS = (
    "lazcdn.", "slatic.", "shopee.", "shp.ee", "hstatic.", "tikicdn.", "tiki.vn",
    "sendo.", "chungsuclamnha.", "vatgia.", "websosanh.", "alicdn.", "alibaba.",
    "aliexpress.", "amazon.", "ebay.", "etsy.", "shutterstock.", "istockphoto.",
    "dreamstime.", "123rf.", "vecteezy.", "freepik.", "depositphotos.", "alamy.",
    "gettyimages.", "tiktok.", "facebook.", "fbcdn.", "youtube.", "ytimg.",
)

TRUSTED_TRAVEL_DOMAINS = (
    "lh3.googleusercontent.com", "lh5.googleusercontent.com", "maps.googleapis.com",
    "media-cdn.tripadvisor.com", "dynamic-media-cdn.tripadvisor.com",
    "cf.bstatic.com", "pix10.agoda.net", "ik.imagekit.io",
    "mia.vn", "vntrip.vn", "mytour.vn", "ivivu.com", "foody.vn", "static.vinwonders.com",
    "vinpearl.com", "vietnam.travel", "vietnamtourism.gov.vn", "vnexpress.net",
    "upload.wikimedia.org", "images.unsplash.com", "images.pexels.com",
)

BAD_URL_TOKENS = (
    "logo", "icon", "banner", "avatar", "1x1", "placeholder", "badge",
    "qrcode", "barcode", "captcha", "watermark", "sprite", "favicon",
    "ban-cau", "bon-cau", "thiet-bi-ve-sinh", "quan-ao", "vay-dam",
)


def _strip_accents(text: str) -> str:
    nfkd = unicodedata.normalize("NFKD", text or "")
    return "".join(c for c in nfkd if not unicodedata.combining(c)).replace("đ", "d").replace("Đ", "D")


def _clean_poi_name_for_search(name: str, province: str) -> str:
    """Removes noise suffixes like '(Cơ sở 1)' or duplicate province names."""
    n = re.sub(r"\s*\([^)]*\)", "", name)
    n = re.sub(r"\s*-\s*" + re.escape(province), "", n, flags=re.IGNORECASE)
    n = re.sub(r"\s+", " ", n).strip()
    return n


def _is_clean_image_url(url: str) -> bool:
    u_low = url.lower()
    dom = urlparse(u_low).netloc
    if any(b in dom for b in BLOCKED_DOMAINS):
        return False
    if any(bad in u_low for bad in BAD_URL_TOKENS):
        return False
    return (
        any(u_low.split("?")[0].endswith(ext) for ext in [".jpg", ".jpeg", ".png", ".webp", ".avif"])
        or "resize" in u_low
        or "upload" in u_low
        or "googleusercontent.com" in dom
    )


def _rank_urls(urls: List[str]) -> List[str]:
    def score(u: str) -> int:
        dom = urlparse(u.lower()).netloc
        for idx, td in enumerate(TRUSTED_TRAVEL_DOMAINS):
            if td in dom:
                return idx
        return 100
    seen = set()
    unique = []
    for u in urls:
        if u not in seen:
            seen.add(u)
            unique.append(u)
    return sorted(unique, key=score)


def search_wikimedia_commons(query: str, province: str = "", timeout: int = 8) -> Optional[Dict[str, Any]]:
    """
    Searches Wikimedia Commons for high-resolution authentic photography.
    Returns dict with source_url, title, and attribution.
    """
    clean_q = re.sub(r"[^\w\s-]", " ", query).strip()
    url = (
        "https://commons.wikimedia.org/w/api.php?action=query"
        f"&generator=search&gsrnamespace=6&gsrsearch={urllib.parse.quote(clean_q)}"
        "&gsrlimit=6&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1400&format=json"
    )
    req = urllib.request.Request(url, headers={"User-Agent": "VistaTravelPlatform/1.0 (contact@vista.vn)"})
    try:
        with urllib.request.urlopen(req, timeout=timeout, context=SSL_CTX) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        pages = data.get("query", {}).get("pages", {})
        prov_ascii = _strip_accents(province).lower()
        candidates = []
        for pid, page in pages.items():
            infos = page.get("imageinfo", [])
            if not infos:
                continue
            info = infos[0]
            thumb_url = info.get("thumburl") or info.get("url")
            if not thumb_url:
                continue
            if any(thumb_url.lower().endswith(ext) for ext in [".svg.png", ".svg", ".pdf", ".ogv", ".djvu", ".tif", ".tiff"]):
                continue
            if "file-type-icons" in thumb_url or "assets/file-type" in thumb_url:
                continue

            title = page.get("title", "").replace("File:", "")
            meta = info.get("extmetadata", {})
            desc = (meta.get("ImageDescription", {}) or {}).get("value", "")
            cats = (meta.get("Categories", {}) or {}).get("value", "")
            blob = _strip_accents(f"{title} {desc} {cats}").lower()

            # Prefer candidates explicitly tied to Vietnam or the target province
            rel_score = 0
            if "vietnam" in blob or "viet nam" in blob:
                rel_score += 2
            if prov_ascii and prov_ascii in blob:
                rel_score += 3
            candidates.append((rel_score, thumb_url, title))

        if candidates:
            candidates.sort(key=lambda x: x[0], reverse=True)
            best_score, best_url, best_title = candidates[0]
            # If the query wasn't already Vietnam-specific and Wikimedia didn't match Vietnam/province at all,
            # avoid returning random foreign landmarks (e.g., US Grand Rounds Scenic Byway)
            if province and best_score == 0 and "vietnam" not in _strip_accents(query).lower():
                return None
            return {
                "source_url": best_url,
                "title": best_title,
                "source": "WIKIMEDIA_COMMONS",
                "attribution": "Wikimedia Commons (CC-BY/Public Domain)"
            }
    except Exception:
        pass
    return None


def search_bing_images(query: str, timeout: int = 10) -> Optional[Dict[str, Any]]:
    """
    Searches public travel reviews and photography using search engine indexing.
    Extracts and ranks clean raw image URLs without e-commerce/stock junk.
    """
    url = f"https://www.bing.com/images/search?q={urllib.parse.quote(query)}&form=HDRSC2&first=1"
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": USER_AGENT,
            "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
            "Referer": "https://www.bing.com/"
        }
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout, context=SSL_CTX) as resp:
            html = resp.read().decode("utf-8", errors="ignore")

        murls = re.findall(r'murl&quot;:&quot;(https?://[^&]+)&quot;', html)
        if not murls:
            murls = re.findall(r'\"murl\":\"(https?://[^\"]+)\"', html)

        valid_urls = _rank_urls([u for u in murls if _is_clean_image_url(u)])[:10]

        if valid_urls:
            return {
                "source_url": valid_urls[0],
                "candidate_urls": valid_urls,
                "title": query,
                "source": "WEB_TRAVEL_CRAWLER",
                "attribution": "Public Travel Review Index"
            }
    except Exception:
        pass
    return None


def find_best_photo_for_destination(name: str, province: str, category: str) -> Optional[Dict[str, Any]]:
    """
    Intelligent router selecting the best source based on POI category:
    - Landmarks / Nature -> Wikimedia Commons first, then Web Crawler.
    - Food / Stays / Cafes -> Web Crawler first, then Wikimedia.
    """
    clean_name = _clean_poi_name_for_search(name, province)
    is_food_or_cafe = any(k in category.lower() for k in ["ẩm thực", "ăn vặt", "nhà hàng", "cà phê", "cafe", "trà", "quán"])
    is_stay = any(k in category.lower() for k in ["khách sạn", "homestay", "resort", "nghỉ dưỡng", "hotel"])

    if is_food_or_cafe or is_stay:
        suffix = "ẩm thực đặc sản" if is_food_or_cafe else "khách sạn nghỉ dưỡng"
        res = search_bing_images(f"{clean_name} {province} {suffix}")
        if res:
            return res
        return search_bing_images(f"{clean_name} {province} Việt Nam")
    else:
        candidates = []
        res = (
            search_wikimedia_commons(f"{clean_name} {province} Vietnam", province=province)
            or search_wikimedia_commons(f"{clean_name} {province}", province=province)
            or search_wikimedia_commons(f"{clean_name} Vietnam", province=province)
        )
        if res and res.get("source_url"):
            candidates.append(res["source_url"])
        web_res = search_bing_images(f"{clean_name} {province} du lịch Việt Nam")
        if web_res:
            candidates.extend(web_res.get("candidate_urls", []))
        if candidates:
            return {
                "source_url": candidates[0],
                "candidate_urls": candidates,
                "title": clean_name,
                "source": "WIKIMEDIA_COMMONS" if res else "WEB_TRAVEL_CRAWLER",
                "attribution": res.get("attribution", "Public Travel Review Index") if res else "Public Travel Review Index"
            }
        return None
