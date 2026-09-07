import asyncio
import time
from pathlib import Path

from app.core.config import settings
from app.services.document_service import DocumentProcessor, EmbeddingService

PDF_PATH = Path(settings.UPLOAD_DIR) / "5448696e-41a2-4d3a-8a63-eb0339ad9e97_tender_277670.pdf"


async def main():
    processor = DocumentProcessor(settings=settings)

    if not PDF_PATH.exists():
        print(f"Missing test PDF: {PDF_PATH}")
        return

    t0 = time.time()
    extraction = await processor.extract_text_with_ocr(
        str(PDF_PATH),
        "pdf",
        use_ocr=True,
        ocr_lang=settings.OCR_LANGUAGE,
    )
    t1 = time.time()

    chunks = processor.chunk_text(extraction["text"])
    t2 = time.time()

    embedder = EmbeddingService()
    unique_chunks = len(set(chunks))

    # Run on first N chunks to keep validation quick.
    sample_chunks = chunks[: min(20, len(chunks))]
    embeddings = await embedder.generate_embeddings_batch(sample_chunks)
    t3 = time.time()

    print("extraction_method:", extraction.get("extraction_method"))
    print("text_chars:", len(extraction.get("text", "")))
    print("chunks:", len(chunks))
    print("unique_chunks:", unique_chunks)
    print("sample_embeddings:", len(embeddings))
    print("timing_extract_sec:", round(t1 - t0, 2))
    print("timing_chunk_sec:", round(t2 - t1, 2))
    print("timing_embed_sample_sec:", round(t3 - t2, 2))


if __name__ == "__main__":
    asyncio.run(main())
