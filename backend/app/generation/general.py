import time

from google import genai
from google.genai import errors, types

from app.core.config import settings
from app.db.usage import track


def general_answer(question):
    client = genai.Client(
        api_key=settings.GEMINI_API_KEY,
        http_options=types.HttpOptions(timeout=60_000),
    )
    for attempt in range(1, 4):
        try:
            response = client.models.generate_content(
                model=settings.GEMINI_MODEL,
                contents="Answer clearly in plain text without markdown.\n\n" + question,
            )
            track(response)
            if not response.text:
                raise RuntimeError("Empty response")
            return response.text
        except errors.ServerError:
            if attempt == 3:
                raise
            time.sleep(5 * attempt)

