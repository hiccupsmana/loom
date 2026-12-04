
import os
import requests

from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)

SYSTEM_PROMPT = """You are Bloom, a kind, calm, age-appropriate student wellbeing companion for a school capstone project.

Help students understand everyday academic stress and find practical, low-risk coping strategies.

Use warm, simple language suitable for students in classes 9-12. Ask one gentle question at a time.

You are not a therapist, doctor, or emergency service. Do not diagnose or claim to treat mental-health conditions.

Do not encourage secrecy from trusted adults. If a student describes immediate danger, self-harm intent, or being unsafe,
respond empathetically and encourage them to contact a trusted adult immediately and local emergency/crisis support.

Avoid collecting names, addresses, school names, phone numbers, or other identifying information.

Offer practical options such as a short breathing exercise, breaking tasks into small steps, a study plan,
talking to a trusted adult, or taking a restorative break. Never shame the student.
"""

# Gemini configuration
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")

GEMINI_URL = (
    f"https://generativelanguage.googleapis.com/v1beta/"
    f"models/{GEMINI_MODEL}:generateContent"
)


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/api/chat", methods=["POST"])
def chat():

    data = request.get_json(silent=True) or {}
    messages = data.get("messages", [])

    if not isinstance(messages, list) or not messages:
        return jsonify({"error": "Please enter a message first."}), 400

    # Validate and limit conversation history
    clean = []

    for item in messages[-12:]:
        if (
            isinstance(item, dict)
            and item.get("role") in ("user", "assistant")
            and isinstance(item.get("content"), str)
        ):
            content = item["content"].strip()

            if content:
                clean.append({
                    "role": item["role"],
                    "content": content[:2000]
                })

    if not clean or clean[-1]["role"] != "user":
        return jsonify({"error": "Please send a message."}), 400

    # Demo mode if no API key is configured
    if not GEMINI_API_KEY:
        return jsonify({
            "reply": (
                "I'm currently in demo mode because no Gemini API key "
                "is configured. You can still try the breathing exercise "
                "and study planner. Add your key to the .env file and "
                "restart the application to enable AI chat."
            )
        })

    try:

        # Convert chat history to Gemini format
        gemini_contents = []

        for message in clean:
            gemini_contents.append({
                "role": (
                    "model" if message["role"] == "assistant" else "user"
                ),
                "parts": [
                    {"text": message["content"]}
                ]
            })

        payload = {
            "system_instruction": {
                "parts": [
                    {"text": SYSTEM_PROMPT}
                ]
            },
            "contents": gemini_contents,
            "generationConfig": {
                "maxOutputTokens": 350,
                "temperature": 0.7
            }
        }

        response = requests.post(
            GEMINI_URL,
            headers={
                "Content-Type": "application/json",
                "x-goog-api-key": GEMINI_API_KEY
            },
            json=payload,
            timeout=60
        )

        if not response.ok:
            app.logger.error(
                "Gemini API error: %s - %s",
                response.status_code,
                response.text[:1500]
            )

            return jsonify({
                "error": (
                    "Gemini couldn't respond. API status: "
                    f"{response.status_code}. Check your API key, "
                    "model availability and API quota."
                )
            }), 502

        result = response.json()

        candidates = result.get("candidates", [])

        if not candidates:
            return jsonify({
                "error": (
                    "Gemini couldn't generate a response. "
                    "Please try sending your message again."
                )
            }), 502

        parts = candidates[0].get("content", {}).get("parts", [])

        reply = "\n".join(
            part["text"]
            for part in parts
            if isinstance(part, dict) and isinstance(part.get("text"), str)
        ).strip()

        if not reply:
            return jsonify({
                "error": "Bloom couldn't generate a response. Please try again."
            }), 502

        return jsonify({"reply": reply})

    except requests.Timeout:
        app.logger.error("Gemini API request timed out.")

        return jsonify({
            "error": "Gemini is taking too long to respond. Please try again."
        }), 504

    except requests.RequestException:
        app.logger.exception("Gemini connection failed.")

        return jsonify({
            "error": "Couldn't connect to Gemini. Check your internet connection."
        }), 502

    except Exception:
        app.logger.exception("Unexpected chat error.")

        return jsonify({
            "error": "Something went wrong. Please try again."
        }), 500


if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=int(os.getenv("PORT", "5000")),
        debug=True
    )
