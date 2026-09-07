# Tesseract OCR Setup Guide

## Overview

This guide explains how to set up Tesseract OCR for the chatbot backend to extract text from scanned PDFs and documents with poor text extraction.

## What is Tesseract OCR?

**Tesseract** is an open-source Optical Character Recognition (OCR) engine that can extract text from images. This chatbot uses it to:

1. **Supplement standard PDF text extraction** - For PDFs with embedded images or scans
2. **Fallback mechanism** - When standard extraction doesn't yield enough text
3. **Hybrid extraction** - Combine both methods for maximum coverage

## Installation Steps

### 1. Install Tesseract on Windows

#### Option A: Using Installer (Recommended)

1. Download the Tesseract OCR installer:
   - Go to: https://github.com/UB-Mannheim/tesseract/wiki/Downloads
   - Download: `tesseract-ocr-w64-setup-v5.x.exe` (for 64-bit Windows)

2. Run the installer:
   - Accept default installation path: `C:\Program Files\Tesseract-OCR`
   - During installation, select language packs:
     - ✅ English (required minimum)
     - ✅ Other languages if needed

3. Verify installation by opening Command Prompt and running:
   ```bash
   tesseract --version
   ```

#### Option B: Using Chocolatey (Advanced)

If you have Chocolatey installed:
```bash
choco install tesseract
```

### 2. Add Tesseract to Python Path (Windows)

The Python `pytesseract` library needs to find the Tesseract executable. You have two options:

#### Option A: Set Environment Variable (Recommended)

1. Press `Win + R`, type `sysdm.cpl`, and press Enter
2. Go to **Advanced** tab → **Environment Variables**
3. Click **New** under System variables
   - Variable name: `PYTESSERACT_FOLDER`
   - Variable value: `C:\Program Files\Tesseract-OCR`
4. Click OK and restart your terminal/IDE

#### Option B: Configure in Code (Already Done)

The code has a fallback mechanism that will auto-detect Tesseract.

### 3. Verify Python Dependencies

Check that all OCR dependencies are installed:

```bash
pip list | grep -E "pytesseract|pdf2image|Pillow"
```

Expected output:
```
Pillow          11.2.0
pdf2image       1.17.0
pytesseract     0.3.13
```

### 4. Test the OCR Setup

Create a test script `test_ocr.py`:

```python
import asyncio
from app.services.ocr_service import OCRService, HybridDocumentExtractor

async def test_ocr():
    # Test OCR availability
    OCRService.check_tesseract_availability()
    
    # Test with a sample PDF
    extractor = HybridDocumentExtractor()
    result = await extractor.extract_with_hybrid_approach(
        file_path="path/to/your/tender_277670.pdf",
        use_ocr=True,
        ocr_lang="eng"
    )
    
    print(f"Extraction Method: {result['extraction_method']}")
    print(f"Standard chars: {result['standard_chars']}")
    print(f"OCR chars: {result['ocr_chars']}")
    print(f"Total text length: {len(result['text'])}")
    
    if result.get('ocr_metadata'):
        print(f"OCR Confidence: {result['ocr_metadata'].get('average_confidence', 0):.2%}")

# Run the test
asyncio.run(test_ocr())
```

## Configuration

Edit `backend/.env` to customize OCR behavior:

```env
# OCR Settings
ENABLE_OCR=true
OCR_LANGUAGE=eng
OCR_DPI=300
OCR_WORKERS=4
OCR_MIN_TEXT_LENGTH=100
```

### Configuration Options

| Setting | Default | Description |
|---------|---------|-------------|
| `ENABLE_OCR` | `true` | Enable/disable OCR for scanned PDFs |
| `OCR_LANGUAGE` | `eng` | Tesseract language code (eng, fra, deu, etc.) |
| `OCR_DPI` | `300` | DPI for PDF→Image conversion (higher = slower but better) |
| `OCR_WORKERS` | `4` | Parallel workers for OCR processing |
| `OCR_MIN_TEXT_LENGTH` | `100` | Min chars needed from standard extraction before using OCR |

## How the Hybrid Extraction Works

```
┌─────────────────────────────────────────────────────────────┐
│ Document Upload                                             │
└────────────────┬────────────────────────────────────────────┘
                 │
                 ▼
        ┌────────────────────┐
        │ Standard Extraction│ (pdfplumber + PyPDF2)
        │ (Fast, Table-aware)│
        └────────────────┬───┘
                         │
                ┌────────┴─────────┐
                │                  │
        ✓ Got enough text?   ✗ Insufficient text?
                │                  │
                ▼                  ▼
        Return as-is      ┌─────────────────┐
        (method: standard)│  Run OCR        │
                          │ (Tesseract)     │
                          └────────┬────────┘
                                   │
                          ┌────────┴─────────┐
                          │                  │
                    ✓ Got OCR text?    ✗ No OCR text?
                          │                  │
                          ▼                  ▼
                    Merge both texts   Use standard only
                    (method: hybrid)  (method: standard)
                    
        ▼
        Split into chunks
        Generate embeddings
        Store in vector DB
```

## Processing Your Tender PDF

### Step 1: Upload the Tender PDF

Using the API:
```bash
curl -X POST http://localhost:8000/api/v1/documents/upload \
  -H "X-Client-Token: YOUR_TOKEN" \
  -F "file=@tender_277670.pdf"
```

### Step 2: Response Will Include Extraction Details

```json
{
  "success": true,
  "session_id": "12345-67890-...",
  "document_id": "doc-abc123-...",
  "filename": "tender_277670.pdf",
  "chunks_created": 156,
  "extraction_method": "hybrid",
  "standard_chars": 2500,
  "ocr_chars": 8200,
  "ocr_confidence": 0.92
}
```

### Step 3: Ask Questions with Full Document Context

The Q&A system can now answer questions about:
- ✅ Tender dates and deadlines
- ✅ Bid amounts and financial details
- ✅ Technical specifications
- ✅ Required documents
- ✅ Eligibility criteria
- ✅ Submission instructions

Example:
```
Question: "What is the tender deadline date?"
Response: "The tender deadline is [DATE extracted from OCR]"

Question: "What is the bid bond amount?"
Response: "The bid bond amount is [AMOUNT extracted from OCR]"

Question: "List all required documents"
Response: "[Documents extracted from scanned pages using OCR]"
```

## Troubleshooting

### Issue 1: "Tesseract not found in system PATH"

**Solution:**
- Install Tesseract from: https://github.com/UB-Mannheim/tesseract/wiki
- Add to environment variables or python code

### Issue 2: "pytesseract.pytesseract.TesseractNotFoundError"

**Solution:**
```python
# Add to your code or .env:
import pytesseract
pytesseract.pytesseract.pytesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'
```

### Issue 3: OCR Too Slow

**Solution:**
- Reduce `OCR_DPI` from 300 to 200
- Increase `OCR_WORKERS` (but watch CPU usage)
- Disable OCR if not needed: `ENABLE_OCR=false`

### Issue 4: Low Confidence Scores

**Solution:**
- Scanned PDFs with low quality may have confidence < 0.7
- You can still query - confidence is just a metric
- Consider: Better scan quality, different PDF, or increase OCR_DPI

## Performance Metrics

Typical processing time for a 10-page tender PDF:

| Method | Time | Quality |
|--------|------|---------|
| Standard (pdfplumber) | 0.5s | ⭐⭐⭐ (for digital PDFs) |
| OCR (Tesseract) | 15-30s | ⭐⭐ (for scanned PDFs) |
| Hybrid | 15-30s | ⭐⭐⭐⭐ (best coverage) |

## Supported Languages

To use OCR in other languages:

1. Download language pack for Tesseract:
   - https://github.com/UB-Mannheim/tesseract/wiki/Downloads

2. Copy to: `C:\Program Files\Tesseract-OCR\tessdata`

3. Set in config: `OCR_LANGUAGE=fra` (for French)

Common codes:
- `eng` - English
- `fra` - French  
- `deu` - German
- `spa` - Spanish
- `hin` - Hindi
- `ara` - Arabic

## Advanced: Fine-tuning OCR

Edit `ocr_service.py` PSM (Page Segmentation Mode):

```python
# PSM Options:
# 0 - Orientation and script detection only
# 1 - Automatic page segmentation with OSD
# 3 - Fully automatic page segmentation (default)
# 6 - Uniform block of text (best for forms/documents)
# 11 - Sparse text

custom_config = r'--oem 3 --psm 6'  # PSM 6 for documents
```

## API Response Structure

When uploading a document with OCR enabled:

```json
{
  "success": true,
  "session_id": "string (UUID)",
  "document_id": "string",
  "filename": "string",
  "chunks_created": 156,
  "error": null,
  
  // Additional fields if OCR was used:
  "extraction_method": "standard | ocr | hybrid",
  "standard_chars": 2500,
  "ocr_chars": 8200,
  "ocr_metadata": {
    "page_count": 10,
    "average_confidence": 0.92,
    "confidence_scores": [0.95, 0.88, 0.90, ...],
    "error_count": 0
  }
}
```

## Questions Answered By OCR

The OCR integration helps answer specific fields from tender documents:

✅ **Tender Details:**
- Tender ID / Reference Number
- Tender Title
- Issue Date
- Closing Date / Deadline
- Opening Date

✅ **Financial Information:**
- Bid Bond Amount
- Performance Bond Amount
- EMD (Earnest Money Deposit)
- Total Project Cost / Budget

✅ **Technical Specifications:**
- Equipment requirements
- Technical specifications
- Standards and certifications required

✅ **Eligibility:**
- Minimum turnover requirements
- Experience prerequisites
- Registration requirements
- Team composition requirements

✅ **Submission:**
- Required documents checklist
- Submission format requirements
- Submission location/method
- Contact person details

## Next Steps

1. ✅ Install Tesseract
2. ✅ Verify Python dependencies
3. ✅ Test with your tender PDF
4. ✅ Upload PDF and run queries
5. ✅ Monitor OCR confidence scores
6. ✅ Adjust settings if needed

## Support

For issues or questions:
- Tesseract docs: https://github.com/UB-Mannheim/tesseract
- pytesseract docs: https://github.com/madmaze/pytesseract
- Check backend logs: `logs/` directory
