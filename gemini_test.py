import os
import requests
from dotenv import load_dotenv

load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY")

url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent"

response = requests.post(
    url,
    headers={
        "Content-Type": "application/json",
        "x-goog-api-key": API_KEY
    },
    json={
        "contents": [{
            "parts": [{
                "text": "Say hello. You are a friendly student stress management assistant."
            }]
        }]
    },
    timeout=60
)

print("Status:", response.status_code)
print(response.text)