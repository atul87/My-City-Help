"""Google Gemini API helpers (backend-only; keys never exposed to frontend)."""

import json
import re

import requests
from flask import current_app


def gemini_generate(prompt, max_tokens=256, temperature=0.3):
    """Call Gemini generateContent. Returns text or None."""
    api_key = current_app.config.get("GEMINI_API_KEY")
    model = current_app.config.get("GEMINI_MODEL", "gemini-1.5-flash")
    if not api_key:
        return None

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{model}:generateContent?key={api_key}"
    )
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "maxOutputTokens": max_tokens,
            "temperature": temperature,
        },
    }
    try:
        resp = requests.post(url, json=payload, timeout=15)
        if not resp.ok:
            current_app.logger.warning("Gemini API error: %s", resp.text[:300])
            return None
        body = resp.json()
        candidates = body.get("candidates", [])
        if not candidates:
            return None
        parts = candidates[0].get("content", {}).get("parts", [])
        return parts[0].get("text", "").strip() if parts else None
    except Exception:
        current_app.logger.exception("Gemini request failed")
        return None


def _parse_json_from_text(text):
    if not text:
        return None
    match = re.search(r"\{[\s\S]*\}", text)
    if not match:
        return None
    try:
        return json.loads(match.group())
    except json.JSONDecodeError:
        return None


def analyze_report_text(description, categories):
    """Use Gemini to suggest category_id and priority. Returns dict or None."""
    if not description or len(description.strip()) < 5:
        return None

    cat_list = [{"id": c.id, "name": c.name_en} for c in categories]
    prompt = (
        "You analyze civic issue reports for Kanpur, Uttar Pradesh, India.\n"
        f"Report description: {description.strip()}\n\n"
        f"Categories (use id): {json.dumps(cat_list)}\n\n"
        "Respond with ONLY valid JSON, no markdown:\n"
        '{"category_id": <number or null>, "priority": "Low"|"Medium"|"High"|"Critical", '
        '"confidence": <0.0-1.0>}'
    )
    text = gemini_generate(prompt, max_tokens=128, temperature=0.2)
    data = _parse_json_from_text(text)
    if not data:
        return None

    priority = data.get("priority")
    if priority not in {"Low", "Medium", "High", "Critical"}:
        priority = None

    category_id = data.get("category_id")
    if category_id is not None:
        try:
            category_id = int(category_id)
        except (TypeError, ValueError):
            category_id = None

    return {
        "category_id": category_id,
        "priority": priority,
        "confidence": float(data.get("confidence", 0.5)),
    }
