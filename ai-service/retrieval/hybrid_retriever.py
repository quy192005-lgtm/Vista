import math
from typing import Any, Dict, List, Optional
from data.loader import data_loader, remove_vietnamese_accents
from models.destination import Destination


class HybridRetriever:
    """
    Hybrid Retrieval Engine (B3):
    1. Hard metadata filtering (province, must_avoid, has_elderly, price_max).
    2. Vietnamese unaccented token + BM25-like relevance scoring + quality signal.
    3. Direct live read from `data_loader` so Backend PostgreSQL syncs are immediately reflected.
    """

    CAFE_SYNONYMS = ("cafe", "ca phe", "coffee", "tra", "tiem tra", "roastery", "quan nuoc", "espresso")

    SEMANTIC_CONCEPTS = {
        "SEM_RELAX_VIEW": ("chill", "thu gian", "yen tinh", "ngam song", "hoang hon", "sunset", "view", "ca phe", "cafe", "tra", "ven song", "mat me", "tho mong"),
        "SEM_HERITAGE_PHOTO": ("hoai co", "co kinh", "lich su", "di tich", "chup hinh", "check in", "song ao", "kien truc", "pho co", "lang tam", "bao tang"),
        "SEM_CULINARY": ("am thuc", "dac san", "an vat", "binh dan", "quan an", "nha hang", "bun", "pho", "banh", "hai san", "com"),
        "SEM_FAMILY_FUN": ("gia dinh", "tre em", "vui choi", "cong vien", "sinh thai", "giai tri", "vuon", "thuy cung"),
        "SEM_COASTAL": ("bien", "bai bien", "dao", "vinh", "binh minh", "hoang hon", "cat trang", "song bien"),
    }

    @classmethod
    def _build_semantic_vector(cls, norm_text: str) -> Dict[str, float]:
        vec: Dict[str, float] = {}
        for concept, kws in cls.SEMANTIC_CONCEPTS.items():
            hits = sum(1 for kw in kws if kw in norm_text)
            if hits > 0:
                vec[concept] = 1.0 + math.log1p(hits)
        padded = f" {norm_text} "
        for i in range(max(0, len(padded) - 2)):
            tri = padded[i : i + 3]
            if tri.strip():
                vec[f"g:{tri}"] = vec.get(f"g:{tri}", 0.0) + 0.35
        return vec

    @staticmethod
    def _cosine_similarity(v1: Dict[str, float], v2: Dict[str, float]) -> float:
        if not v1 or not v2:
            return 0.0
        if len(v1) > len(v2):
            v1, v2 = v2, v1
        dot = sum(val * v2.get(k, 0.0) for k, val in v1.items())
        if dot <= 0.0:
            return 0.0
        n1 = math.sqrt(sum(val * val for val in v1.values()))
        n2 = math.sqrt(sum(val * val for val in v2.values()))
        if n1 == 0.0 or n2 == 0.0:
            return 0.0
        return dot / (n1 * n2)

    @staticmethod
    def _tokenize(text: str) -> List[str]:
        clean = remove_vietnamese_accents(str(text or "")).lower()
        return [t for t in "".join(c if c.isalnum() or c.isspace() else " " for c in clean).split() if len(t) >= 2]

    @classmethod
    def _is_cafe_query(cls, raw_query_norm: str) -> bool:
        return any(syn in raw_query_norm for syn in ("cafe", "ca phe", "coffee", "roastery", "tiem tra"))

    @classmethod
    def search(
        cls,
        province: str = "",
        query: str = "",
        limit: int = 10,
        must_avoid: Optional[List[str]] = None,
        has_elderly: bool = False,
        max_price_vnd: Optional[int] = None,
    ) -> List[Dict[str, Any]]:
        clean_prov = (province or "").strip()
        canonical_prov = data_loader.get_canonical_province_name(clean_prov) if clean_prov else None
        if clean_prov and not canonical_prov:
            return []

        pool: List[Destination] = (
            data_loader.get_by_province(canonical_prov)
            if canonical_prov
            else list(data_loader.destinations)
        )

        avoid_tokens = [remove_vietnamese_accents(a).lower().strip() for a in (must_avoid or []) if a and a.strip()]
        query_tokens = cls._tokenize(query)
        raw_query_norm = remove_vietnamese_accents(query or "").lower().strip()
        is_cafe_q = cls._is_cafe_query(raw_query_norm)
        query_vec = cls._build_semantic_vector(raw_query_norm) if raw_query_norm else {}

        scored: List[tuple] = []
        for d in pool:
            if has_elderly and d.walking_load == "STRENUOUS":
                continue
            if max_price_vnd is not None and d.price_min > max_price_vnd:
                continue

            name_norm = remove_vietnamese_accents(d.name).lower()
            cat_norm = remove_vietnamese_accents(d.category).lower()
            desc_norm = remove_vietnamese_accents(d.description or "").lower()
            tags_norm = remove_vietnamese_accents(" ".join(getattr(d, "tags", None) or [])).lower()
            combined_norm = f"{name_norm} {cat_norm} {desc_norm} {tags_norm}".strip()

            if avoid_tokens and any(av in combined_norm for av in avoid_tokens):
                continue

            score = 0.0
            if raw_query_norm:
                if raw_query_norm in name_norm:
                    score += 50.0
                elif raw_query_norm in cat_norm:
                    score += 32.0

                is_cafe_dest = any(syn in combined_norm for syn in cls.CAFE_SYNONYMS)
                if is_cafe_q and is_cafe_dest:
                    score += 36.0

                sem_sim = cls._cosine_similarity(query_vec, cls._build_semantic_vector(combined_norm))
                score += sem_sim * 32.0

                if query_tokens:
                    name_hits = sum(1 for tok in query_tokens if tok in name_norm)
                    cat_hits = sum(1 for tok in query_tokens if tok in cat_norm)
                    desc_hits = sum(1 for tok in query_tokens if tok in desc_norm or tok in tags_norm)
                    total_hits = name_hits * 3.0 + cat_hits * 2.0 + desc_hits * 1.0
                    if total_hits == 0 and raw_query_norm not in combined_norm and not (is_cafe_q and is_cafe_dest) and sem_sim < 0.18:
                        continue
                    score += total_hits * (12.0 / math.sqrt(len(query_tokens)))
            else:
                score += 10.0

            if getattr(d, "data_source", "") in ("BACKEND_POSTGRES", "VISTA_CURATED_CSV", "VISTA_CURATED"):
                score += 15.0
            if getattr(d, "photo_url", ""):
                score += 4.0

            scored.append((score, d))

        scored.sort(key=lambda x: x[0], reverse=True)
        return [
            {
                "id": d.id,
                "name": d.name,
                "province": d.province,
                "category": d.category,
                "latitude": d.latitude,
                "longitude": d.longitude,
                "priceMin": d.price_min,
                "priceMax": d.price_max,
                "description": d.description or d.local_tip or "",
                "walking_load": d.walking_load,
                "photo_url": d.photo_url or "",
                "data_source": d.data_source,
            }
            for _, d in scored[:limit]
        ]
