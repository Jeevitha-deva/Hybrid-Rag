import io
from pathlib import Path

import pymupdf
from docx import Document
from docx.table import Table


def extract_pdf(data: bytes) -> list[dict]:
    sections = []
    with pymupdf.open(stream=data, filetype="pdf") as pdf:
        for number, page in enumerate(pdf, start=1):
            text = page.get_text().strip()
            if text:
                sections.append({"text": text, "page": number, "location": f"page {number}"})
    return sections


def extract_docx(data: bytes) -> list[dict]:
    sections = []
    heading = "Start"
    number = 0
    for block in Document(io.BytesIO(data)).iter_inner_content():
        number += 1
        if isinstance(block, Table):
            text = "\n".join(
                " | ".join(cell.text.strip() for cell in row.cells) for row in block.rows
            )
        else:
            text = block.text.strip()
            if text and block.style and block.style.name.startswith("Heading"):
                heading = text
        if text:
            location = f"{heading}, block {number}"
            sections.append({"text": text, "page": None, "location": location})
    return sections


def extract_txt(data: bytes) -> list[dict]:
    try:
        content = data.decode("utf-8-sig")
    except UnicodeDecodeError:
        content = data.decode("cp1252", errors="replace")

    lines = content.splitlines()
    sections = []
    for start in range(0, len(lines), 40):
        part = lines[start:start + 40]
        text = "\n".join(part).strip()
        if text:
            location = f"lines {start + 1}-{start + len(part)}"
            sections.append({"text": text, "page": None, "location": location})
    return sections


EXTRACTORS = {".pdf": extract_pdf, ".docx": extract_docx, ".txt": extract_txt}


def extract_text(filename: str, data: bytes) -> list[dict]:
    extension = Path(filename).suffix.lower()
    if extension not in EXTRACTORS:
        raise ValueError("Only PDF, DOCX and TXT files are supported.")

    sections = EXTRACTORS[extension](data)
    if not sections:
        raise ValueError("No text found. The file may be empty or a scanned image.")
    return sections