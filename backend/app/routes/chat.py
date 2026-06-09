from flask import Blueprint, jsonify, request, current_app
import requests

chat_bp = Blueprint("chat", __name__)

SYSTEM_PROMPT = (
    "You are a helpful civic assistant for Kanpur, Uttar Pradesh, India. "
    "Help citizens report potholes, garbage, street lights, water leaks, and track reports. "
    "Keep answers concise and practical. Mention the Report Issue and Track sections when relevant."
)


@chat_bp.route("/chat", methods=["POST"])
def chat():
    """AI-backed civic assistant. Proxies to Gemini when configured, otherwise deterministic responses."""
    data = request.get_json(silent=True) or {}
    message = (data.get("message") or "").strip()
    if not message:
        return jsonify({"error": "Message is required"}), 400

    api_key = current_app.config.get("GEMINI_API_KEY")
    model = current_app.config.get("GEMINI_MODEL", "gemini-1.5-flash")

    if api_key:
        try:
            url = (
                f"https://generativelanguage.googleapis.com/v1beta/models/"
                f"{model}:generateContent?key={api_key}"
            )
            payload = {
                "contents": [
                    {
                        "parts": [
                            {"text": f"{SYSTEM_PROMPT}\n\nUser: {message}\nAssistant:"}
                        ]
                    }
                ],
                "generationConfig": {"maxOutputTokens": 256, "temperature": 0.4},
            }
            resp = requests.post(url, json=payload, timeout=15)
            if resp.ok:
                body = resp.json()
                candidates = body.get("candidates", [])
                if candidates:
                    parts = candidates[0].get("content", {}).get("parts", [])
                    text = parts[0].get("text", "").strip() if parts else ""
                    if text:
                        return jsonify({"response": text}), 200
            current_app.logger.warning("Gemini API returned no text: %s", resp.text[:200])
        except Exception:
            current_app.logger.exception("Gemini API proxy failed")

    msg = message.lower()
    if any(word in msg for word in ("hello", "hi", "namaste")):
        response = "Hello. I can help you report an issue, track a report, or understand civic rewards."
    elif "track" in msg or "status" in msg:
        response = "Open Track, enter the KNP tracking ID from your submission, and select Track Report."
    elif "pothole" in msg or "road" in msg:
        response = "Choose the Pothole category, add the exact location and a clear photo, then submit the report."
    elif "garbage" in msg or "waste" in msg:
        response = "Choose the Garbage category and include how long collection has been missed."
    elif "reward" in msg or "point" in msg:
        response = "Signed-in citizens earn 10 points for a submitted report and 25 more when it is resolved."
    elif "report" in msg:
        response = "Open Report Issue and complete the four steps: category, details, location, and evidence."
    else:
        response = "I can help with reporting issues, tracking KNP reports, categories, points, and rewards."

    return jsonify({"response": response}), 200
