import re
import logging
from urllib.parse import urlparse
from typing import Dict, Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
import requests
from bs4 import BeautifulSoup

# Setup logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(levelname)s - %(message)s")
logger = logging.getLogger("url_validator")

app = FastAPI(
    title="ICBF ITA Matrix URL Validator Microservice",
    description="Microservice to validate availability and verify CMS content errors on submitted URLs.",
    version="1.0.0"
)

# Enable CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class UrlRequest(BaseModel):
    url: str = Field(..., description="The HTTP/HTTPS URL of the evidence to validate.")

class ValidationResponse(BaseModel):
    status: str = Field(..., description="'valid' if the URL is accessible and clean, 'invalid' otherwise.")
    reason: str = Field(..., description="A detailed explanation of the validation result.")
    details: Dict[str, Any] = Field(default_factory=dict, description="Additional metadata about the validation check.")

# CMS error and empty search keywords
KEYWORDS_FOR_ERROR = [
    'no se encontraron resultados',
    'no tiene permiso para ver',
    'página no encontrada',
    'error en la consulta',
    'acceso denegado'
]

# Intranet/SharePoint detection patterns
INTRANET_PATTERNS = [
    r"\.sharepoint\.com",
    r"\.icbf\.gov\.local",
    r"\.icbf\.local",
    r"//intranet",
    r"//sharepoint",
    r"10\.\d+\.\d+\.\d+",  # Private class A
    r"192\.168\.\d+\.\d+", # Private class C
    r"172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+" # Private class B
]

def is_intranet_or_sharepoint(url: str) -> bool:
    """
    Checks if a URL belongs to a SharePoint or Intranet environment.
    These URLs are simulated because they are typically behind a VPN or credentials.
    """
    parsed = urlparse(url)
    hostname = parsed.hostname or ""
    
    # Check against host pattern rules
    for pattern in INTRANET_PATTERNS:
        if re.search(pattern, url, re.IGNORECASE) or re.search(pattern, hostname, re.IGNORECASE):
            return True
    return False

@app.post("/validate-url", response_model=ValidationResponse)
async def validate_url(payload: UrlRequest):
    url = payload.url.strip()
    logger.info(f"Received validation request for URL: {url}")
    
    # Basic scheme check
    if not url.startswith(("http://", "https://")):
        return ValidationResponse(
            status="invalid",
            reason="La URL debe comenzar con http:// o https://",
            details={"error_type": "invalid_scheme"}
        )

    # 1. Simulación de SharePoint o Intranet corporativa
    if is_intranet_or_sharepoint(url):
        logger.info(f"URL detected as SharePoint/Intranet: {url}. Simulating success.")
        return ValidationResponse(
            status="valid",
            reason="Enlace óptimo (Simulado: SharePoint o Intranet de alcance corporativo/VPN)",
            details={
                "simulated": True,
                "domain_type": "SharePoint/Intranet"
            }
        )

    # 2. Petición HTTP GET con timeout de 10 segundos
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36"
    }
    
    try:
        response = requests.get(url, headers=headers, timeout=10, allow_redirects=True)
    except requests.exceptions.Timeout:
        logger.warning(f"Timeout checking URL: {url}")
        return ValidationResponse(
            status="invalid",
            reason="Error de disponibilidad (Timeout de conexión de 10s excedido)",
            details={"error_type": "timeout", "timeout_seconds": 10}
        )
    except requests.exceptions.ConnectionError:
        logger.warning(f"Connection error checking URL: {url}")
        return ValidationResponse(
            status="invalid",
            reason="Error de disponibilidad (No se pudo establecer conexión o resolver el host)",
            details={"error_type": "connection_error"}
        )
    except requests.exceptions.RequestException as e:
        logger.error(f"Request exception checking URL: {url} - {str(e)}")
        return ValidationResponse(
            status="invalid",
            reason=f"Error de disponibilidad (No se pudo acceder a la URL: {type(e).__name__})",
            details={"error_type": "request_exception", "message": str(e)}
        )

    # 3. Comprobar códigos de estado HTTP diferentes de 200
    if response.status_code != 200:
        logger.warning(f"URL returned status code {response.status_code}: {url}")
        return ValidationResponse(
            status="invalid",
            reason=f"Error de disponibilidad (Código de estado HTTP: {response.status_code})",
            details={
                "error_type": "http_status_error",
                "http_status_code": response.status_code
            }
        )

    # 4. Analizar cuerpo de HTML usando BeautifulSoup
    try:
        soup = BeautifulSoup(response.text, "html.parser")
        
        # Strip script & style elements to extract clean text
        for script_or_style in soup(["script", "style"]):
            script_or_style.decompose()
            
        page_text = soup.get_text()
        
        # Search case-insensitively for CMS empty searches / error flags
        page_text_lower = page_text.lower()
        
        # Also check page title explicitly
        page_title = (soup.title.string or "") if soup.title else ""
        page_title_lower = page_title.lower()

        for keyword in KEYWORDS_FOR_ERROR:
            if keyword in page_text_lower or keyword in page_title_lower:
                logger.warning(f"CMS error keyword '{keyword}' found in URL: {url}")
                return ValidationResponse(
                    status="invalid",
                    reason="Búsqueda vacía / Mensaje de error detectado en la página",
                    details={
                        "error_type": "cms_error_keyword",
                        "matched_keyword": keyword
                    }
                )

    except Exception as e:
        logger.error(f"Error parsing HTML body for URL: {url} - {str(e)}")
        # If parsing fails but HTTP code was 200, we consider it valid but add details.
        # This prevents blocking valid non-HTML documents (like PDFs, Excel files, etc.)
        content_type = response.headers.get("Content-Type", "")
        if "application/pdf" in content_type or "application/octet-stream" in content_type:
            logger.info(f"URL points to a binary file ({content_type}). Bypassing HTML keyword checks.")
            return ValidationResponse(
                status="valid",
                reason="Enlace óptimo y público (Archivo Binario/Documento)",
                details={"content_type": content_type}
            )
            
        return ValidationResponse(
            status="valid",
            reason="Enlace óptimo y público (Sin validación de contenido HTML)",
            details={
                "warning": f"HTML parsing error: {str(e)}",
                "content_type": content_type
            }
        )

    # 5. Enlace óptimo y público
    logger.info(f"URL successfully validated: {url}")
    return ValidationResponse(
        status="valid",
        reason="Enlace óptimo y público",
        details={
            "http_status_code": 200,
            "content_type": response.headers.get("Content-Type", "")
        }
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
