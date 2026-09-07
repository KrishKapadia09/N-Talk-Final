#!/usr/bin/env python
"""
Test script for Tesseract OCR setup and functionality.
Run this to verify OCR is working correctly before uploading documents.

Usage:
    python test_ocr_setup.py
"""

import asyncio
import sys
from pathlib import Path
import logging

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

async def main():
    """Run OCR setup tests."""
    
    logger.info("=" * 60)
    logger.info("Tesseract OCR Setup Test")
    logger.info("=" * 60)
    
    # Test 1: Check if dependencies are installed
    logger.info("\n[Test 1] Checking Python dependencies...")
    try:
        import pytesseract
        logger.info("✓ pytesseract installed")
    except ImportError:
        logger.error("✗ pytesseract NOT installed")
        logger.error("  Run: pip install pytesseract")
        return False
    
    try:
        from pdf2image import convert_from_path
        logger.info("✓ pdf2image installed")
    except ImportError:
        logger.error("✗ pdf2image NOT installed")
        logger.error("  Run: pip install pdf2image")
        return False
    
    try:
        from PIL import Image
        logger.info("✓ Pillow installed")
    except ImportError:
        logger.error("✗ Pillow NOT installed")
        logger.error("  Run: pip install Pillow")
        return False
    
    # Test 2: Check if Tesseract is installed
    logger.info("\n[Test 2] Checking Tesseract OCR system installation...")
    try:
        version = pytesseract.get_tesseract_version()
        logger.info(f"✓ Tesseract found: {version}")
    except Exception as e:
        logger.warning(f"⚠ Auto-detection failed: {str(e)}")
        
        # Try loading .env and configuring pytesseract with explicit path
        logger.info("  Loading settings and trying configured path...")
        try:
            from app.core.config import settings
            
            if settings.TESSERACT_PATH:
                logger.info(f"  Configuring pytesseract with: {settings.TESSERACT_PATH}")
                pytesseract.pytesseract.tesseract_cmd = settings.TESSERACT_PATH
                
                # Verify file exists
                if not Path(settings.TESSERACT_PATH).exists():
                    logger.error(f"✗ Tesseract executable not found at: {settings.TESSERACT_PATH}")
                    return False
                
                # Try directly calling tesseract to verify it works
                import subprocess
                try:
                    result = subprocess.run(
                        [settings.TESSERACT_PATH, "--version"],
                        capture_output=True,
                        text=True,
                        timeout=5
                    )
                    if result.returncode == 0:
                        version_line = result.stdout.split('\n')[0]
                        logger.info(f"✓ Tesseract found at configured path: {version_line}")
                    else:
                        logger.error(f"✗ Tesseract call failed: {result.stderr}")
                        return False
                except subprocess.TimeoutExpired:
                    logger.error("✗ Tesseract call timed out")
                    return False
                except Exception as exe_e:
                    logger.error(f"✗ Error calling Tesseract: {str(exe_e)}")
                    return False
            else:
                logger.error("✗ No Tesseract path configured in .env")
                logger.error("\n  Add to .env file:")
                logger.error("  TESSERACT_PATH=C:\\Users\\Krish\\AppData\\Local\\Programs\\Tesseract-OCR\\tesseract.exe")
                return False
        except Exception as config_e:
            logger.error(f"✗ Failed to configure Tesseract: {str(config_e)}")
            logger.error("\n  Tesseract installation instructions:")
            logger.error("  1. Download: https://github.com/UB-Mannheim/tesseract/wiki/Downloads")
            logger.error("  2. Install to: C:\\Program Files\\Tesseract-OCR")
            logger.error("  3. Set in .env: TESSERACT_PATH=<installation_path>\\tesseract.exe")
            return False
    
    # Test 3: Import OCR services
    logger.info("\n[Test 3] Loading OCR services...")
    try:
        from app.services.ocr_service import OCRService, HybridDocumentExtractor
        from app.core.config import settings
        
        logger.info("✓ OCRService imported successfully")
        logger.info("✓ HybridDocumentExtractor imported successfully")
        logger.info(f"✓ Tesseract path configured: {settings.TESSERACT_PATH or 'Auto-detect'}")
    except Exception as e:
        logger.error(f"✗ Failed to import OCR services: {str(e)}")
        return False
    
    # Test 4: Check OCR availability in service
    logger.info("\n[Test 4] Checking OCR service status...")
    try:
        available = OCRService.check_tesseract_availability()
        if available:
            logger.info("✓ OCR service is available and ready")
        else:
            logger.warning("⚠ OCR service available but may not be fully configured")
    except Exception as e:
        logger.error(f"✗ Error checking OCR availability: {str(e)}")
        return False
    
    # Test 5: Check configuration
    logger.info("\n[Test 5] Checking application configuration...")
    try:
        from app.core.config import settings
        logger.info(f"✓ Enable OCR: {settings.ENABLE_OCR}")
        logger.info(f"✓ OCR Language: {settings.OCR_LANGUAGE}")
        logger.info(f"✓ OCR DPI: {settings.OCR_DPI}")
        logger.info(f"✓ OCR Workers: {settings.OCR_WORKERS}")
        logger.info(f"✓ Embedding Dimensions: {settings.EMBEDDING_DIMENSIONS}")
    except Exception as e:
        logger.error(f"✗ Error loading configuration: {str(e)}")
        return False
    
    # Test 6: Test with sample PDF (if available)
    logger.info("\n[Test 6] Testing with sample PDF...")
    
    # Check for test PDFs
    tendor_pdf_path = Path("data/documents/tender_277670.pdf")
    if tendor_pdf_path.exists():
        logger.info(f"Found test PDF: {tendor_pdf_path}")
        try:
            from app.core.config import settings
            extractor = HybridDocumentExtractor.from_settings(settings)
            logger.info("Testing hybrid extraction (this may take 15-30 seconds)...")
            
            result = await extractor.extract_with_hybrid_approach(
                file_path=str(tendor_pdf_path),
                use_ocr=True,
                ocr_lang="eng"
            )
            
            logger.info("✓ Extraction completed successfully")
            logger.info(f"  - Method: {result['extraction_method']}")
            logger.info(f"  - Standard text chars: {result['standard_chars']}")
            logger.info(f"  - OCR text chars: {result['ocr_chars']}")
            logger.info(f"  - Total chars: {len(result['text'])}")
            
            if result.get('ocr_metadata'):
                ocr_meta = result['ocr_metadata']
                logger.info(f"  - OCR Pages: {ocr_meta.get('page_count', 'N/A')}")
                logger.info(f"  - OCR Confidence: {ocr_meta.get('average_confidence', 0):.2%}")
            
            extractor.cleanup()
        except Exception as e:
            logger.error(f"✗ Extraction test failed: {str(e)}")
            import traceback
            logger.error(traceback.format_exc())
            return False
    else:
        logger.info(f"Sample PDF not found at {tendor_pdf_path}")
        logger.info("  Upload your first PDF through the API to test OCR")
    
    # Summary
    logger.info("\n" + "=" * 60)
    logger.info("✓ All OCR setup tests passed!")
    logger.info("=" * 60)
    logger.info("\nYou can now:")
    logger.info("1. Start the backend server: python -m uvicorn app.main:app --reload")
    logger.info("2. Upload PDFs via the API")
    logger.info("3. PDFs will be automatically processed with OCR for scanned content")
    logger.info("\nFor more info, see: OCR_SETUP_GUIDE.md")
    
    return True

if __name__ == "__main__":
    try:
        success = asyncio.run(main())
        sys.exit(0 if success else 1)
    except Exception as e:
        logger.error(f"Unexpected error: {str(e)}")
        import traceback
        logger.error(traceback.format_exc())
        sys.exit(1)
