import sys
import os
import unittest
from unittest.mock import patch, MagicMock
import requests

# Add current folder to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from main import validate_url, UrlRequest, is_intranet_or_sharepoint

class TestURLValidator(unittest.IsolatedAsyncioTestCase):
    
    def test_intranet_detection(self):
        # Assert typical intranet and SharePoint patterns
        self.assertTrue(is_intranet_or_sharepoint("https://icbf-my.sharepoint.com/personal/something"))
        self.assertTrue(is_intranet_or_sharepoint("http://intranet/documents/ita"))
        self.assertTrue(is_intranet_or_sharepoint("https://sub.icbf.gov.local/transparencia"))
        self.assertTrue(is_intranet_or_sharepoint("http://192.168.1.50/evidencias"))
        self.assertFalse(is_intranet_or_sharepoint("https://www.google.com"))
        self.assertFalse(is_intranet_or_sharepoint("https://transparencia.icbf.gov.co"))

    @patch('requests.get')
    async def test_validate_valid_url(self, mock_get):
        # Mock successful request
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.text = "<html><head><title>Portal ICBF</title></head><body><h1>Evidencia de cumplimiento</h1></body></html>"
        mock_response.headers = {"Content-Type": "text/html"}
        mock_get.return_value = mock_response

        res = await validate_url(UrlRequest(url="https://www.google.com"))
        self.assertEqual(res.status, "valid")
        self.assertEqual(res.reason, "Enlace óptimo y público")

    @patch('requests.get')
    async def test_validate_invalid_status(self, mock_get):
        # Mock a 404 response
        mock_response = MagicMock()
        mock_response.status_code = 404
        mock_get.return_value = mock_response

        res = await validate_url(UrlRequest(url="https://www.example.com/not-found"))
        self.assertEqual(res.status, "invalid")
        self.assertIn("Error de disponibilidad (Código de estado HTTP: 404)", res.reason)

    @patch('requests.get')
    async def test_validate_timeout(self, mock_get):
        # Mock connection timeout
        mock_get.side_effect = requests.exceptions.Timeout()

        res = await validate_url(UrlRequest(url="https://slow-site.com"))
        self.assertEqual(res.status, "invalid")
        self.assertIn("Timeout de conexión de 10s excedido", res.reason)

    @patch('requests.get')
    async def test_validate_cms_keywords(self, mock_get):
        # Test finding "Acceso denegado" keyword
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.text = "<html><body><div>Lo sentimos, acceso denegado a este recurso.</div></body></html>"
        mock_response.headers = {"Content-Type": "text/html"}
        mock_get.return_value = mock_response

        res = await validate_url(UrlRequest(url="https://some-cms.com"))
        self.assertEqual(res.status, "invalid")
        self.assertIn("Búsqueda vacía / Mensaje de error detectado en la página", res.reason)
        self.assertEqual(res.details.get("matched_keyword"), "acceso denegado")

    async def test_sharepoint_simulation(self):
        # Test simulated bypass for sharepoint URLs
        res = await validate_url(UrlRequest(url="https://icbf-my.sharepoint.com/:f:/g/personal/evidencia"))
        self.assertEqual(res.status, "valid")
        self.assertIn("Simulado: SharePoint o Intranet", res.reason)
        self.assertTrue(res.details.get("simulated"))

if __name__ == "__main__":
    unittest.main()
