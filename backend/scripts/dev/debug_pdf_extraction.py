#!/usr/bin/env python
"""
Debug script to analyze PDF extraction and OCR results.
Shows what text is being extracted and why answers might not be found.
"""

import asyncio
import sys
from pathlib import Path
import logging

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

async def debug_pdf_extraction(pdf_path: str):
    """
    Debug PDF extraction to see what text is being extracted.
    """
    
    if not Path(pdf_path).exists():
        logger.error(f"PDF not found: {pdf_path}")
        return False
    
    logger.info("=" * 80)
    logger.info(f"Analyzing PDF: {pdf_path}")
    logger.info("=" * 80)
    
    try:
        from app.services.document_service import DocumentProcessor
        from app.core.config import settings
        
        processor = DocumentProcessor(settings=settings)
        
        # Step 1: Try standard extraction
        logger.info("\n[Step 1] Standard PDF Text Extraction...")
        logger.info("-" * 80)
        
        try:
            standard_text = processor.extract_text(pdf_path, "pdf")
            logger.info(f"✓ Extracted {len(standard_text)} characters")
            logger.info(f"✓ First 500 characters:\n{standard_text[:500]}")
            logger.info(f"✓ Last 500 characters:\n{standard_text[-500:]}")
        except Exception as e:
            logger.error(f"✗ Standard extraction failed: {str(e)}")
            standard_text = ""
        
        # Step 2: Try OCR extraction
        logger.info("\n[Step 2] OCR Text Extraction (if needed)...")
        logger.info("-" * 80)
        
        try:
            from app.services.ocr_service import HybridDocumentExtractor
            
            extractor = HybridDocumentExtractor.from_settings(settings)
            if extractor.ocr_service:
                logger.info("Running OCR extraction...")
                ocr_text, ocr_metadata = await extractor.ocr_service.extract_text_from_pdf_ocr_async(
                    pdf_path,
                    lang="eng",
                    dpi=300
                )
                
                logger.info(f"✓ OCR extracted {len(ocr_text)} characters")
                logger.info(f"✓ Pages processed: {ocr_metadata.get('page_count', 'N/A')}")
                logger.info(f"✓ Average confidence: {ocr_metadata.get('average_confidence', 0):.2%}")
                logger.info(f"✓ Errors: {ocr_metadata.get('error_count', 0)}")
                
                if ocr_text:
                    logger.info(f"✓ First 500 OCR characters:\n{ocr_text[:500]}")
            else:
                logger.warning("OCR service not available")
        except Exception as e:
            logger.error(f"✗ OCR extraction failed: {str(e)}")
            import traceback
            logger.error(traceback.format_exc())
        
        # Step 3: Hybrid approach
        logger.info("\n[Step 3] Hybrid Extraction Result...")
        logger.info("-" * 80)
        
        extraction_result = await processor.extract_text_with_ocr(
            pdf_path,
            "pdf",
            use_ocr=True,
            ocr_lang="eng"
        )
        
        logger.info(f"✓ Extraction method: {extraction_result['extraction_method']}")
        logger.info(f"✓ Standard chars: {extraction_result['standard_chars']}")
        logger.info(f"✓ OCR chars: {extraction_result['ocr_chars']}")
        logger.info(f"✓ Total chars: {len(extraction_result['text'])}")
        
        if extraction_result.get('ocr_metadata'):
            ocr_meta = extraction_result['ocr_metadata']
            logger.info(f"✓ OCR Confidence: {ocr_meta.get('average_confidence', 0):.2%}")
        
        # Step 4: Show chunking
        logger.info("\n[Step 4] Text Chunking...")
        logger.info("-" * 80)
        
        chunks = processor.chunk_text(extraction_result['text'])
        logger.info(f"✓ Created {len(chunks)} chunks")
        logger.info(f"✓ Chunk size: {settings.CHUNK_SIZE} chars")
        logger.info(f"✓ Chunk overlap: {settings.CHUNK_OVERLAP} chars")
        
        logger.info("\nFirst 5 chunks:")
        for i, chunk in enumerate(chunks[:5]):
            logger.info(f"\n--- Chunk {i+1} ({len(chunk)} chars) ---")
            logger.info(chunk[:300] + ("..." if len(chunk) > 300 else ""))
        
        # Step 5: Look for keywords
        logger.info("\n[Step 5] Searching for Key Fields...")
        logger.info("-" * 80)
        
        full_text = extraction_result['text'].lower()
        
        keywords = {
            "Tender Date": ["tender date", "issue date", "release date", "published date"],
            "Submission Date": ["submission date", "closing date", "deadline", "bid deadline", "tender deadline"],
            "Bid Amount": ["bid amount", "bid bond", "bid value", "earnest money", "emd"],
            "Opening Date": ["opening date", "bid opening", "opening time"],
            "Tender ID": ["tender id", "rfp", "rfq", "tender no", "tender number"],
        }
        
        for field, search_terms in keywords.items():
            found = False
            for term in search_terms:
                if term in full_text:
                    logger.info(f"✓ Found '{field}' (keyword: '{term}')")
                    found = True
                    break
            if not found:
                logger.warning(f"✗ Not found '{field}' - searched: {', '.join(search_terms)}")
        
        # Step 6: Diagnosis
        logger.info("\n[Step 6] Diagnosis...")
        logger.info("-" * 80)
        
        if len(extraction_result['text']) < 100:
            logger.error("✗ ISSUE: Too little text extracted (< 100 chars)")
            logger.error("  Possible causes:")
            logger.error("  1. PDF is image-only and OCR didn't extract text")
            logger.error("  2. PDF is password protected")
            logger.error("  3. PDF has unusual encoding")
        elif extraction_result['extraction_method'] == "ocr":
            ocr_conf = extraction_result.get('ocr_metadata', {}).get('average_confidence', 0)
            if ocr_conf < 0.5:
                logger.warning(f"⚠ Low OCR confidence: {ocr_conf:.2%}")
                logger.info("  Try increasing OCR_DPI to 400-600 for better quality")
        
        if len(chunks) == 1:
            logger.warning("⚠ Only 1 chunk created - very short document or extraction failed")
            logger.info(f"  Total text: {len(extraction_result['text'])} chars")
            logger.info(f"  Chunk size: {settings.CHUNK_SIZE}")
        
        logger.info("\n" + "=" * 80)
        logger.info("Debug analysis complete!")
        logger.info("=" * 80)
        
        return True
        
    except Exception as e:
        logger.error(f"Debug analysis failed: {str(e)}")
        import traceback
        logger.error(traceback.format_exc())
        return False

if __name__ == "__main__":
    pdf_path = "data/documents/tender_277735.pdf"
    
    if len(sys.argv) > 1:
        pdf_path = sys.argv[1]
    
    success = asyncio.run(debug_pdf_extraction(pdf_path))
    sys.exit(0 if success else 1)
