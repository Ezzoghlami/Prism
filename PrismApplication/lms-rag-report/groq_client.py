"""
groq_client.py
──────────────
Drop-in replacement for Ollama.
Uses Groq's free API (Llama 3.1 70B) — no credit card, no expiry.
Get your free key at: https://console.groq.com
"""

import requests
import json
from config import GROQ_API_KEY, GROQ_URL, GROQ_MODEL


class GroqClient:

    def __init__(self):
        if not GROQ_API_KEY:
            raise ValueError(
                "GROQ_API_KEY is not set. "
                "Get your free key at https://console.groq.com "
                "and add it to your .env file."
            )
        self.headers = {
            "Authorization": f"Bearer {GROQ_API_KEY}",
            "Content-Type": "application/json",
        }

    def generate(
        self,
        system_prompt: str,
        user_message: str,
        temperature: float = 0.3,
        max_tokens: int = 2048,
    ) -> str:
        """
        Send a system + user message to Groq and return the text response.
        Compatible with the OpenAI chat completions format.
        """
        messages = [
            {"role": "system", "content": system_prompt.strip()},
            {"role": "user", "content": user_message.strip()},
        ]

        payload = {
            "model": GROQ_MODEL,
            "messages": messages,
            "temperature": temperature,
            "max_completion_tokens": max_tokens,
            "stream": False,
        }

        try:
            data = self._post(payload)
        except RuntimeError as exc:
            # Some Groq-compatible models still expect the legacy field name.
            if "max_completion_tokens" not in str(exc):
                raise
            payload["max_tokens"] = payload.pop("max_completion_tokens")
            data = self._post(payload)

        return data["choices"][0]["message"]["content"].strip()

    def generate_json(
        self,
        system_prompt: str,
        user_message: str,
        temperature: float = 0.1,
        max_tokens: int = 2048,
    ) -> dict:
        """
        Same as generate() but forces JSON output and parses it.
        Use when you need structured data back from the LLM.
        """
        json_system = (
            system_prompt
            + "\n\nIMPORTANT: Respond ONLY with valid JSON. "
              "No markdown, no explanation, no backticks."
        )
        raw = self.generate(json_system, user_message, temperature, max_tokens)

        # Strip accidental markdown fences
        clean = raw.strip()
        if clean.startswith("```"):
            clean = clean.split("\n", 1)[-1]
        if clean.endswith("```"):
            clean = clean.rsplit("```", 1)[0]

        return json.loads(clean.strip())

    def _post(self, payload: dict) -> dict:
        response = requests.post(
            GROQ_URL,
            headers=self.headers,
            json=payload,
            timeout=60,
        )

        if response.ok:
            return response.json()

        message = self._extract_error_message(response)
        raise RuntimeError(f"Groq API error ({response.status_code}): {message}")

    @staticmethod
    def _extract_error_message(response: requests.Response) -> str:
        try:
            data = response.json()
        except ValueError:
            return response.text.strip() or "Unknown error"

        if isinstance(data, dict):
            error = data.get("error")
            if isinstance(error, dict):
                return error.get("message") or json.dumps(error)
            if isinstance(error, str):
                return error
            if data.get("message"):
                return str(data["message"])

        return json.dumps(data)
# Singleton — import this everywhere
groq = GroqClient()
