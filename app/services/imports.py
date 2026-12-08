"""Import and prepare legal source files for the review workflow."""

from dataclasses import replace
from pathlib import Path

from app.config import Settings
from app.rag.extract import extract_images, extract_pdf
from app.services.admin import commit_import, list_documents
from app.services.storage import store_file


def import_pdf_document(settings: Settings, filename: str, title: str, document_type: str, path: Path):
    chunks = extract_pdf(path, title)
    if not chunks:
        raise ValueError("No legal sections could be extracted. Prepare a searchable PDF or upload page images for OCR.")
    asset = store_file(settings.legal_ai_storage_root, path)
    commit_import(settings, filename, chunks, document_type, "pdf_text", None, [], [(0, asset)])
    return next(item for item in list_documents(settings.legal_ai_database) if item.source_file == filename)


def import_scanned_pages(settings: Settings, source_file: str, title: str, document_type: str,
                         pages: list[Path], workspace: Path):
    chunks, confidence, warnings = extract_images(pages, title, workspace / "data" / "ocr" / "tessdata")
    if not chunks:
        raise ValueError("No readable text was found in these images.")
    chunks = [replace(item, source_file=source_file, source_id=f"{source_file}-{i}") for i, item in enumerate(chunks)]
    assets = [(page_number, store_file(settings.legal_ai_storage_root, path))
              for page_number, path in enumerate(pages, 1)]
    commit_import(settings, source_file, chunks, document_type, "ocr", confidence, warnings, assets)
    return next(item for item in list_documents(settings.legal_ai_database) if item.source_file == source_file)
