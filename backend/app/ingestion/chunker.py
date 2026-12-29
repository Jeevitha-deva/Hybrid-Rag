import re
from itertools import groupby

CHUNK_SIZE = 200  # words
CHUNK_OVERLAP = 40  # words


def chunk_sections(sections: list[dict], size: int = CHUNK_SIZE, overlap: int = CHUNK_OVERLAP) -> list[dict]:
    if overlap < 0 or overlap >= size:
        raise ValueError("Overlap must be 0 or more and smaller than the chunk size.")

    chunks = []
    # Never mix two PDF pages in one chunk, so the page citation stays correct.
    for page, group in groupby(sections, key=lambda section: section["page"]):
        words = []
        for section in group:
            parts = re.findall(r"\S+\s*", section["text"] + "\n")
            words.extend((part, section["location"]) for part in parts)

        for start in range(0, len(words), size - overlap):
            window = words[start:start + size]
            first, last = window[0][1], window[-1][1]
            chunks.append({
                "index": len(chunks),
                "text": "".join(word for word, _ in window).strip(),
                "page": page,
                "location": first if first == last else f"{first} to {last}",
            })
            if start + size >= len(words):
                break
    return chunks