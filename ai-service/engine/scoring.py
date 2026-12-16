from typing import List, Optional, Tuple
from models.destination import Destination
from models.constraints import UserConstraints
from data.loader import has_exact_token
from services.weather_advisor import get_weather_advisory
from services.geo_calculator import haversine_km

INTEREST_KEYWORD_MAP = {
    "biển": ["biển", "bãi tắm", "đảo", "vịnh", "bán đảo", "hòn", "bến", "cảng", "du thuyền", "sông", "hồ", "phá"],
    "nghỉ dưỡng": ["nghỉ dưỡng", "resort", "spa", "khoáng nóng", "suối khoáng", "thư giãn", "công viên", "vườn"],
    "beach": ["biển", "bãi tắm", "đảo", "vịnh", "nghỉ dưỡng", "du thuyền", "sông", "hồ"],
    "văn hóa": ["văn hóa", "di tích", "lịch sử", "bảo tàng", "chùa", "đền", "nhà thờ", "dinh", "lăng", "cổ", "di sản", "miếu", "thánh thất"],
    "di sản": ["di sản", "di tích", "lịch sử", "bảo tàng", "cố đô", "thành cổ", "phố cổ", "chùa", "nhà thờ", "dinh", "lăng"],
    "culture": ["văn hóa", "di tích", "lịch sử", "bảo tàng", "chùa", "đền", "nhà thờ", "dinh", "lăng"],
    "ẩm thực": ["ẩm thực", "quán", "nhà hàng", "đặc sản", "chợ", "bún", "phở", "cơm", "hải sản", "bánh", "ăn uống", "lẩu", "nướng", "ốc", "hủ tiếu", "mì", "chè"],
    "cuisine": ["ẩm thực", "quán", "nhà hàng", "đặc sản", "chợ", "bún", "phở", "cơm", "bánh", "ăn uống", "chè"],
    "thiên nhiên": ["thiên nhiên", "sinh thái", "vườn", "rừng", "núi", "thác", "hồ", "công viên", "suối", "đồi", "thung lũng", "cần giờ"],
    "sinh thái": ["sinh thái", "vườn", "rừng", "thảo cầm viên", "suối", "thác", "hồ", "đảo", "công viên"],
    "nature": ["thiên nhiên", "sinh thái", "vườn", "rừng", "núi", "thác", "hồ", "công viên"],
    "vui chơi": ["vui chơi", "giải trí", "công viên", "khu du lịch", "cáp treo", "nhà hát", "phố đi bộ", "quảng trường", "thảo cầm viên", "landmark", "skyview", "suối tiên", "đầm sen"],
    "giải trí": ["giải trí", "vui chơi", "công viên", "nhà hát", "phố đi bộ", "skyview", "landmark", "du thuyền", "cáp treo"],
    "entertainment": ["vui chơi", "giải trí", "công viên", "khu du lịch", "nhà hát", "phố đi bộ", "skyview"],
    "check-in": ["check-in", "sống ảo", "cảnh quan", "cầu", "tháp", "phố đi bộ", "ngắm cảnh", "view", "cà phê", "biểu tượng", "bưu điện", "nhà thờ", "landmark", "rooftop"],
    "sống ảo": ["check-in", "sống ảo", "cảnh quan", "ngắm cảnh", "rooftop", "cà phê", "phố", "bảo tàng mỹ thuật"],
    "photo": ["check-in", "sống ảo", "cảnh quan", "cầu", "tháp", "ngắm cảnh", "rooftop"],
    "cà phê": ["cà phê", "cafe", "coffee", "trà", "tiệm", "roastery", "acoustic", "rooftop"],
    "thư giãn": ["cà phê", "cafe", "trà", "spa", "nghỉ dưỡng", "khoáng nóng", "rooftop"],
    "cafe": ["cà phê", "cafe", "coffee", "trà", "rooftop"],
    "chợ đêm": ["chợ đêm", "phố đi bộ", "đêm", "phố ẩm thực", "chợ", "vĩnh khánh", "hồ thị kỷ", "bến thành", "bùi viện"],
    "phố đi bộ": ["phố đi bộ", "chợ đêm", "nguyễn huệ", "bùi viện", "đêm", "quảng trường", "dạo phố"],
    "nightlife": ["chợ đêm", "phố đi bộ", "đêm", "phố ẩm thực", "du thuyền"],
    "trekking": ["trekking", "leo núi", "khám phá", "hang", "động", "đèo", "thác", "mạo hiểm", "địa đạo", "rừng"],
    "khám phá": ["khám phá", "địa đạo", "rừng", "hang", "động", "biệt động", "núi", "đảo"],
    "adventure": ["trekking", "leo núi", "khám phá", "địa đạo", "rừng", "hang", "động"],
    "khoáng nóng": ["khoáng nóng", "suối khoáng", "spa", "massage", "bùn khoáng", "thư giãn", "nghỉ dưỡng"],
    "spa": ["spa", "khoáng nóng", "suối khoáng", "massage", "nghỉ dưỡng"],
    "wellness": ["khoáng nóng", "suối khoáng", "spa", "nghỉ dưỡng"],
    "làng nghề": ["làng nghề", "mua sắm", "chợ", "thủ công", "gốm", "lụa", "truyền thống", "đặc sản", "bình tây", "bến thành"],
    "mua sắm": ["mua sắm", "chợ", "trung tâm thương mại", "đặc sản", "làng nghề", "bến thành", "bình tây"],
    "crafts": ["làng nghề", "mua sắm", "chợ", "thủ công", "truyền thống"],
}


class DestinationScoringEngine:
    @classmethod
    def calculate_score(
        cls,
        dest: Destination,
        constraints: UserConstraints,
        target_slot: str
    ) -> float:
        score, _ = cls.calculate_score_with_explanation(dest, constraints, target_slot)
        return score

    @staticmethod
    def calculate_score_with_explanation(
        dest: Destination,
        constraints: UserConstraints,
        target_slot: str,
        reference_coords: Optional[Tuple[float, float]] = None,
    ) -> Tuple[float, List[str]]:
        explanations: List[str] = []
        score = 50.0  # Điểm cơ sở
        norm_name = dest.name.lower()
        norm_cat = dest.category.lower()
        norm_desc = (dest.description or "").lower()

        # 2-Tier Curation Bonus: Tier 1 curated landmarks (CSV or synced PostgreSQL) stay primary over raw Tier-2 OSM POIs
        import config
        is_curated = getattr(dest, "data_source", "") in ("VISTA_CURATED_CSV", "VISTA_CURATED", "BACKEND_POSTGRES") or str(dest.id).startswith("dest-")
        if target_slot in ("MORNING", "AFTERNOON", "EVENING"):
            if is_curated:
                score += max(42.0, config.RANKING_WEIGHTS.get("curated_landmark_bonus", 18.0))
            elif getattr(dest, "data_source", "") == "OPENSTREETMAP_REAL" and norm_cat in ("thiên nhiên & ngắm cảnh", "khám phá"):
                score -= 14.0
        elif target_slot == "NOON" and is_curated:
            score += 20.0

        # Signature Iconic Landmarks & Authentic Local Specialties Bonus (over obscure generic OSM nodes)
        ICONIC_TOKENS = [
            "đại nội", "hoàng thành", "thiên mụ", "tự đức", "khải định", "minh mạng", "trường tiền", "sông hương", "chợ đông ba",
            "bún bò huế", "bánh khoái", "bánh lọc", "bánh bèo", "chè hẻm", "cơm hến",
            "mỹ khê", "ngũ hành sơn", "sơn trà", "linh ứng", "cầu rồng", "bà nà", "chăm", "bánh tráng trần", "mì quảng", "cầu tình yêu",
            "hoàn kiếm", "văn miếu", "quốc tử giám", "trấn quốc", "phố cổ", "đồng xuân", "bánh tôm", "cà phê giảng", "hồ tây", "lăng bác", "hỏa lò",
        ]
        if any(tok in norm_name for tok in ICONIC_TOKENS):
            score += 75.0
        elif "được ghi nhận trên openstreetmap" in norm_desc or "nguồn openstreetmap" in norm_desc:
            score -= 35.0

        # Check rainy season outdoor penalty (-30)
        month = 11
        if constraints.start_date:
            try:
                month = int(str(constraints.start_date).split("-")[1])
            except Exception:
                month = 11
        weather_info = get_weather_advisory(dest.province, month)
        is_rainy = bool(weather_info.get("is_rainy_season"))
        is_hot_weather = False
        try:
            import re as _re
            temps = [int(t) for t in _re.findall(r"(\d+)\s*°C", str(weather_info.get("temp_range", "")))]
            if temps and max(temps) >= 33:
                is_hot_weather = True
        except Exception:
            is_hot_weather = False

        if is_rainy:
            is_outdoor_exposed = (
                dest.indoor_outdoor == "OUTDOOR"
                or any(k in norm_name or k in norm_cat for k in ["biển", "bãi biển", "công viên nước", "đèo", "thác"])
            )
            if is_outdoor_exposed:
                score -= 30.0

        # 1. SLOT-SPECIFIC SCORING (Chấm điểm chuyên biệt theo từng khung giờ + điều phối theo thời tiết)
        is_pure_food_spot = (
            any(has_exact_token(k, norm_name) or has_exact_token(k, norm_cat) for k in ["ẩm thực", "nhà hàng", "quán ăn", "quán cơm", "bún", "phở", "bánh", "chè", "đặc sản", "hải sản", "lẩu", "nướng"])
            and not any(k in norm_name or k in norm_cat for k in ["chợ", "phố cổ", "phố đi bộ", "chùa", "đền", "bảo tàng", "biển"])
        )
        if target_slot == "MORNING":
            if is_pure_food_spot:
                score -= 120.0
            elif "MORNING" in dest.suitable_slots:
                score += 45.0
            else:
                score -= 15.0

            # Sáng ưu tiên ngắm cảnh, thiên nhiên, di tích, tâm linh đón bình minh (đặc biệt khi trưa/chiều nắng gắt hoặc mưa rào chiều)
            if dest.indoor_outdoor == "OUTDOOR":
                score += 27.0 if (is_rainy or is_hot_weather) else 15.0
            if any(k in norm_name or k in norm_cat for k in ["chùa", "đền", "núi", "đèo", "vịnh", "thắng cảnh", "lăng"]):
                score += 20.0
            # Tránh điểm chỉ mở tối hoặc bar/pub
            if any(k in norm_name or k in norm_cat for k in ["chợ đêm", "bar", "pub", "club"]):
                score -= 60.0

        elif target_slot == "NOON":
            is_food = (
                dest.category in ["Ăn uống", "Ẩm thực"]
                or "NOON" in dest.suitable_slots
                or any(has_exact_token(k, norm_name) or has_exact_token(k, norm_cat) for k in ["ẩm thực", "quán", "cơm", "bún", "phở", "bánh", "đặc sản", "nhà hàng", "chợ"])
            )
            if is_food:
                score += 75.0
                if any(has_exact_token(mk, norm_name) or has_exact_token(mk, norm_cat) for mk in ["nhà hàng", "quán ăn", "cơm", "bún", "phở", "mì", "hải sản", "bánh khoái", "bánh canh", "lẩu", "nướng"]):
                    score += 35.0
            else:
                # Slot NOON bắt buộc ưu tiên ẩm thực nghỉ trưa; địa điểm tham quan bị trừ điểm mạnh
                score -= 180.0

            if dest.indoor_outdoor == "INDOOR":
                score += 15.0  # Tránh nắng đỉnh đầu

        elif target_slot == "AFTERNOON":
            if is_pure_food_spot:
                score -= 120.0
            elif "AFTERNOON" in dest.suitable_slots:
                score += 40.0
            if not is_pure_food_spot and (dest.indoor_outdoor == "INDOOR" or any(k in norm_name or k in norm_cat for k in ["bảo tàng", "làng nghề", "cà phê", "cafe", "bãi biển", "biển", "ngắm cảnh", "di tích", "công viên"])):
                score += 25.0
            # Weather-driven slot reordering: mưa hoặc nắng gắt đầu chiều ưu tiên điểm trong nhà/bảo tàng/cà phê
            if is_rainy or is_hot_weather:
                if dest.indoor_outdoor == "INDOOR" or any(k in norm_name or k in norm_cat for k in ["bảo tàng", "cà phê", "cafe", "nhà hát", "trung tâm thương mại", "spa"]):
                    score += 22.0
                elif dest.indoor_outdoor == "OUTDOOR" and not any(k in norm_name or k in norm_cat for k in ["biển", "bãi biển"]):
                    score -= 18.0

        elif target_slot == "EVENING":
            if "EVENING" in dest.suitable_slots or "NIGHT" in dest.suitable_slots:
                score += 35.0
            # Tối ưu tiên điểm mở muộn, phố đi bộ, chợ đêm, cầu ngắm cảnh, du thuyền, ẩm thực đêm
            is_evening_vibe = any(
                has_exact_token(k, norm_name) or has_exact_token(k, norm_cat)
                for k in ["phố đi bộ", "chợ đêm", "du thuyền", "cầu", "sông", "đêm", "ẩm thực", "quán"]
            )
            if is_evening_vibe:
                score += 40.0
            # Smart Dinner / Nightlife pairing bonus
            if any(k in norm_name or k in norm_cat for k in ["chợ đêm", "phố ẩm thực", "hải sản", "lẩu", "nướng", "nhà hàng", "bún", "phở", "ẩm thực"]):
                score += 28.0

            # Kiểm tra giờ đóng cửa nếu có trong DB: nếu đóng trước 17:30 thì trừ điểm nặng
            if dest.opening_hours:
                close_str = dest.opening_hours.get("close") or dest.opening_hours.get("closing")
                if close_str:
                    try:
                        c_h = int(close_str.split(":")[0])
                        if c_h <= 17:
                            score -= 80.0
                    except Exception:
                        pass

        # 2. Ràng buộc Must-include / Must-visit / Must-avoid & Phản hồi phiên (Interactive Feedback Loop)
        must_visit_all = [str(x).lower().strip() for x in (constraints.must_include or []) + (getattr(constraints, "must_visit_ids", []) or []) if str(x).strip()]
        if dest.id.lower() in must_visit_all or any(m in norm_name for m in must_visit_all):
            score += 500.0
        if any(a.lower() in norm_name for a in constraints.must_avoid):
            score -= 300.0

        rejected_ids = {str(rid).strip().lower() for rid in (getattr(constraints, "rejected_destination_ids", None) or []) if str(rid).strip()}
        if dest.id.lower() in rejected_ids:
            score -= 600.0
        rejected_subtypes = {str(st).strip().upper() for st in (getattr(constraints, "rejected_subtypes", None) or []) if str(st).strip()}
        if rejected_subtypes:
            from engine.routing import _get_broad_subtype
            if _get_broad_subtype(dest) in rejected_subtypes:
                score -= 140.0

        # 3. Phù hợp sở thích người dùng (Priority Interests & Secondary Interests)
        import config
        combined_text = f"{norm_name} {norm_cat} {norm_desc}"
        matched_any_interest = False
        prio_list = [str(p).lower().strip() for p in (getattr(constraints, "priority_interests", None) or []) if str(p).strip()]
        all_interests = list(constraints.interests or [])
        for p in prio_list:
            if not any(p == i.lower().strip() for i in all_interests):
                all_interests.insert(0, p)

        for idx, interest in enumerate(all_interests):
            norm_int = interest.lower().strip()
            is_explicit_prio = (norm_int in prio_list) if prio_list else (idx < 3)
            priority_weight = (
                max(120.0, config.RANKING_WEIGHTS["priority_interest_match"])
                if is_explicit_prio
                else max(55.0, config.RANKING_WEIGHTS["secondary_interest_match"])
            )

            # Kiểm tra khớp trực tiếp hoặc qua từ điển mở rộng
            expanded_keywords = [norm_int]
            for key_phrase, kw_list in INTEREST_KEYWORD_MAP.items():
                if key_phrase in norm_int:
                    expanded_keywords.extend(kw_list)

            # Tách thêm các cụm từ con qua dấu '&' hoặc ','
            for sub_part in norm_int.replace("&", ",").split(","):
                sp = sub_part.strip()
                if len(sp) >= 3:
                    expanded_keywords.append(sp)

            if any(kw in combined_text for kw in set(expanded_keywords)):
                score += priority_weight
                matched_any_interest = True
                # Extra primary match bonus when keyword matches name/category directly (e.g. actual beach for 'biển')
                if "biển" in norm_int and any(bk in f"{norm_name} {norm_cat}" for bk in ["bãi biển", "biển ", "bãi tắm", "bãi sao", "bãi khem", "bãi dài", "mỹ khê", "non nước", "an bàng", "kỳ co", "thuận an", "lăng cô", "phá tam giang"]):
                    score += 45.0
                elif "ẩm thực" in norm_int and any(fk in f"{norm_name} {norm_cat}" for fk in ["ẩm thực", "ăn uống", "nhà hàng", "quán", "bún", "phở", "mì", "cơm", "bánh", "chè", "hải sản"]):
                    score += 40.0 if is_explicit_prio else 25.0
                elif any(ck in norm_int for ck in ["cà phê", "cafe", "coffee", "thư giãn"]) and any(cf in f"{norm_name} {norm_cat}" for cf in ["cà phê", "cafe", "coffee", "trà", "rooftop", "vườn", "đồi"]):
                    score += 55.0 if is_explicit_prio else 30.0
                elif any(wk in norm_int for wk in ["khoáng nóng", "spa", "nghỉ dưỡng", "wellness"]) and any(wf in f"{norm_name} {norm_cat}" for wf in ["khoáng nóng", "suối khoáng", "spa", "massage", "nghỉ dưỡng", "resort", "suối", "thác"]):
                    score += 55.0 if is_explicit_prio else 30.0

        if all_interests and not matched_any_interest:
            score -= 45.0

        # 3b. Phân tích ghi chú tự do (custom_notes) — xử lý cả mong muốn cụ thể lẫn từ khóa loại trừ ("không đi ...", "tránh ...")
        custom_notes_low = (getattr(constraints, "custom_notes", None) or "").lower().strip()
        if custom_notes_low:
            import re as _notes_re
            from data.loader import remove_vietnamese_accents as _rm_acc
            notes_no_acc = " ".join(_rm_acc(custom_notes_low).split())
            name_no_acc = " ".join(_rm_acc(norm_name).split())

            # Negative clauses: "không đi núi", "tránh chợ", "không leo", "không thích biển"
            neg_matches = _notes_re.findall(r"(?:không\s+(?:đi|thích|muốn|ghé|leo)|tránh|bỏ)\s+([a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\s]{2,25})", custom_notes_low)
            for neg_phrase in neg_matches:
                neg_tokens = [t.strip() for t in neg_phrase.split() if len(t.strip()) >= 2 and t.strip() not in ("và", "hoặc", "các", "những", "đi", "đến", "quá", "nhiều")]
                if any(has_exact_token(tok, f"{norm_name} {norm_cat}") for tok in neg_tokens):
                    score -= 260.0

            # Full destination name mentioned directly in custom_notes (handles short words like "O Lé", "Bà Sửu")
            if len(name_no_acc) >= 4 and name_no_acc in notes_no_acc and not any(name_no_acc in _rm_acc(nm) for nm in neg_matches):
                score += 450.0

            # Smart implicit persona & pace detection from free-text custom_notes
            if any(k in custom_notes_low for k in ["người già", "người lớn tuổi", "ông bà", "bố mẹ", "ít đi bộ", "nhẹ nhàng", "không leo"]):
                if dest.walking_load == "LIGHT":
                    score += 45.0
                elif dest.walking_load == "STRENUOUS":
                    score -= 150.0
            if any(k in custom_notes_low for k in ["trẻ em", "em bé", "con nhỏ", "gia đình", "gia dinh"]):
                if any(k in combined_text for k in ["công viên", "thủy cung", "safari", "vinwonders", "biển", "giải trí", "bảo tàng", "sinh thái"]):
                    score += 35.0
                elif dest.walking_load == "STRENUOUS":
                    score -= 50.0
            if any(k in custom_notes_low for k in ["tiết kiệm", "bình dân", "giá rẻ", "miễn phí"]) and dest.price_min <= 80000:
                score += 25.0
            elif any(k in custom_notes_low for k in ["cao cấp", "sang trọng", "resort", "chill", "sang chảnh"]) and (dest.price_min >= 150000 or any(k in combined_text for k in ["resort", "spa", "du thuyền", "skyview", "nhà hàng"])):
                score += 35.0

            # Positive keyword & place name matching from custom_notes
            for key_phrase, kw_list in INTEREST_KEYWORD_MAP.items():
                if key_phrase in custom_notes_low and not any(key_phrase in nm for nm in neg_matches):
                    if any(kw in combined_text for kw in kw_list):
                        score += 48.0
            # Direct place-name / specific noun boost from custom_notes (e.g., "Thuận An", "Đại Nội", "Phá Tam Giang")
            note_words = [w.strip(",.;!?") for w in custom_notes_low.split() if len(w.strip(",.;!?")) >= 3]
            stop_words = {"tôi", "muốn", "thích", "chuyến", "lịch", "trình", "không", "tránh", "ngày", "người", "nhóm", "cùng", "với", "cho", "tại", "đến", "xem", "chơi", "nghỉ"}
            meaningful_words = [w for w in note_words if w not in stop_words and not any(w in nm for nm in neg_matches)]
            matched_note_tokens = sum(1 for w in meaningful_words if w in f"{norm_name} {norm_cat}")
            if matched_note_tokens >= 2:
                score += 110.0
            elif matched_note_tokens == 1:
                score += 35.0

        pace_norm = config.normalize_pace(getattr(constraints, "pace", "MODERATE"))
        if pace_norm == "RELAXED":
            if dest.walking_load == "LIGHT" or any(k in combined_text for k in ["cà phê", "cafe", "trà", "nghỉ dưỡng", "spa", "khoáng nóng", "rooftop"]):
                score += 25.0
            elif dest.walking_load == "STRENUOUS":
                score -= 40.0
        elif pace_norm == "INTENSIVE":
            if getattr(dest, "avg_duration_min", 90) <= 120:
                score += 15.0

        # 4. Phù hợp hồ sơ đoàn và hạng ngân sách (Giai đoạn 3.2)
        if constraints.has_elderly:
            if not dest.auto_classified:
                score += 15.0
            if dest.walking_load == "LIGHT":
                score += 25.0
            elif dest.walking_load == "STRENUOUS":
                score -= 150.0
            elif dest.auto_classified and dest.walking_load != "LIGHT":
                score -= 20.0

            stairs = getattr(dest, "stairs_level", "LOW")
            if stairs in ("NONE", "LOW"):
                score += 20.0
            elif stairs == "HIGH":
                score -= 60.0

        if constraints.has_children:
            if any(k in combined_text for k in ["công viên", "thủy cung", "safari", "vinwonders", "thảo cầm viên", "biển", "giải trí", "bảo tàng", "sinh thái"]):
                score += 25.0
            if dest.walking_load == "LIGHT":
                score += 15.0
            elif dest.walking_load == "STRENUOUS":
                score -= 30.0

        travel_with_low = (constraints.travel_with or "").lower()
        is_couple = (
            "cặp đôi" in travel_with_low
            or "couple" in travel_with_low
            or (constraints.people_count == 2 and not constraints.has_elderly and not constraints.has_children)
        )
        if is_couple:
            if any(k in combined_text for k in ["hoàng hôn", "cà phê", "cafe", "rooftop", "bãi biển", "ngắm cảnh", "du thuyền", "skyview", "phố cổ", "lãng mạn"]):
                score += 18.0

        tier = (constraints.budget_tier or "standard").lower().strip()
        if tier in ("luxury", "premium"):
            if dest.price_min >= 150000 or any(k in combined_text for k in ["nhà hàng", "resort", "nghỉ dưỡng", "du thuyền", "skyview", "landmark", "spa", "khoáng nóng", "cáp treo", "nhà hát"]):
                score += 45.0
            wants_market = any("chợ" in (i or "").lower() for i in (constraints.interests or []))
            if not wants_market and ("chợ " in norm_name or norm_name.startswith("chợ")):
                score -= 65.0
        elif tier == "economy":
            if dest.price_min <= 80000:
                score += 15.0
                explanations.append(f"Chi phí phù hợp mức tiết kiệm ({dest.price_min:,}đ).")

        # 5. Khớp tags thuộc tính địa điểm (Phase 4)
        dest_tags = [str(t).lower() for t in (getattr(dest, "tags", None) or [])]
        if dest_tags and custom_notes_low:
            matched_tags = [t for t in dest_tags if t in custom_notes_low]
            if matched_tags:
                score += 18.0 * len(matched_tags)
                explanations.append(f"Khớp tiện ích yêu cầu ({', '.join(matched_tags)}).")

        # 6. Độ tin cậy dữ liệu & xác minh (Phase 2)
        v_status = getattr(dest, "verification_status", "UNVERIFIED")
        d_conf = float(getattr(dest, "data_confidence", 0.5) or 0.5)
        if v_status == "VERIFIED":
            score += 12.0 + (d_conf * 6.0)
            explanations.append(f"Dữ liệu đã xác minh (độ tin cậy {int(d_conf * 100)}%).")
        elif v_status == "ESTIMATED":
            score += 4.0 + (d_conf * 3.0)
            explanations.append(f"Dữ liệu chuẩn hóa có kiểm soát (độ tin cậy {int(d_conf * 100)}%).")
        else:
            score -= 8.0
            explanations.append("Dữ liệu chưa xác minh đầy đủ, ưu tiên thấp hơn điểm đã xác minh.")

        # 6b. Feedback Loop Penalty (Phase 5)
        try:
            from engine.feedback import feedback_tracker
            fb_penalty = feedback_tracker.get_penalty(dest.id, session_id=getattr(constraints, "session_id", None))
            if fb_penalty < 0:
                score += fb_penalty
                explanations.append("Điều chỉnh giảm nhẹ ưu tiên dựa trên phản hồi đổi/bỏ điểm trước đó.")
        except Exception:
            pass

        # 6. Khoảng cách tham chiếu (nếu có tọa độ trung tâm / điểm trước)
        if reference_coords and len(reference_coords) == 2:
            dist_km = haversine_km(reference_coords[0], reference_coords[1], dest.latitude, dest.longitude)
            if dist_km <= 3.0:
                score += 15.0
                explanations.append(f"Gần tuyến di chuyển (~{dist_km:.1f} km).")
            elif dist_km > 15.0:
                score -= 12.0
                explanations.append(f"Cách xa khu vực trung tâm (~{dist_km:.1f} km).")

        # 7. Thời gian tham quan & khung giờ
        dur = int(getattr(dest, "avg_duration_min", 90) or 90)
        if target_slot in getattr(dest, "suitable_slots", []):
            explanations.append(f"Phù hợp khung giờ {target_slot} (~{dur} phút).")

        # 8. Chốt chặn Hard Constraint: Không để điểm tổng che lấp vi phạm điều kiện bắt buộc
        combined_lc = f"{norm_name} {norm_cat}"
        avoid_terms = [a.strip().lower() for a in (getattr(constraints, "must_avoid", None) or []) if a and a.strip()]
        if avoid_terms and any(av in combined_lc for av in avoid_terms):
            score = min(score, -1000.0)
            explanations.insert(0, "VI PHẠM điều kiện loại trừ (must_avoid) — bị khóa điểm.")
        if getattr(constraints, "has_elderly", False) and getattr(dest, "walking_load", "MODERATE") == "STRENUOUS":
            score = min(score, -1000.0)
            explanations.insert(0, "VI PHẠM điều kiện người cao tuổi (độ dốc/tốn sức cao) — bị khóa điểm.")

        if not explanations:
            explanations.append(f"Phù hợp tuyến tham quan tại {dest.province}.")

        return score, explanations
