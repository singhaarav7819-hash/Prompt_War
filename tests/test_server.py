"""Automated tests for Student Success AI backend (Python standard library only)."""

import json
import threading
import unittest
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer
from unittest.mock import patch

import server


class PredictionLogicTests(unittest.TestCase):
    def test_weighted_score_uses_30_40_30_formula(self):
        result = server.compute_local_prediction("Test Student", 100, 50, 0)
        self.assertEqual(result["score"], 50)

    def test_low_risk_classification(self):
        result = server.compute_local_prediction("Low Student", 97, 88, 90)
        self.assertEqual(result["score"], 91)
        self.assertEqual(result["riskLevel"], "Low")

    def test_medium_risk_classification(self):
        result = server.compute_local_prediction("Medium Student", 74, 68, 72)
        self.assertEqual(result["score"], 71)
        self.assertEqual(result["riskLevel"], "Medium")

    def test_high_risk_classification(self):
        result = server.compute_local_prediction("High Student", 45, 38, 40)
        self.assertEqual(result["score"], 41)
        self.assertEqual(result["riskLevel"], "High")

    def test_prediction_contains_three_suggestions_and_plan_steps(self):
        result = server.compute_local_prediction("Plan Student", 45, 38, 40)
        self.assertEqual(len(result["suggestions"]), 3)
        self.assertEqual(len(result["studyPlan"]), 3)


class BackendEndpointTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.httpd = ThreadingHTTPServer(("127.0.0.1", 0), server.StudentSuccessHandler)
        cls.thread = threading.Thread(target=cls.httpd.serve_forever, daemon=True)
        cls.thread.start()
        cls.base_url = f"http://127.0.0.1:{cls.httpd.server_port}"

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown()
        cls.httpd.server_close()
        cls.thread.join(timeout=2)

    def request(self, path, method="GET", payload=None, raw_data=None):
        data = raw_data
        headers = {}
        if payload is not None:
            data = json.dumps(payload).encode("utf-8")
            headers["Content-Type"] = "application/json"
        req = urllib.request.Request(
            self.base_url + path, data=data, headers=headers, method=method
        )
        try:
            with urllib.request.urlopen(req, timeout=3) as response:
                return response.status, response.headers, response.read()
        except urllib.error.HTTPError as error:
            return error.code, error.headers, error.read()

    def test_health_endpoint_returns_ok(self):
        with patch.object(server, "get_gemini_api_key", return_value="test-key"):
            status, _, body = self.request("/api/health")
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(body), {"status": "ok", "geminiConfigured": True})

    def test_health_endpoint_supports_head(self):
        status, headers, body = self.request("/api/health", method="HEAD")
        self.assertEqual(status, 200)
        self.assertEqual(headers.get("Content-Type"), "application/json; charset=utf-8")
        self.assertEqual(body, b"")

    def test_private_backend_file_is_not_served(self):
        status, _, _ = self.request("/server.py")
        self.assertEqual(status, 404)

    def test_invalid_json_is_rejected(self):
        status, _, body = self.request(
            "/api/analyze", method="POST", raw_data=b"{not-json"
        )
        self.assertEqual(status, 400)
        self.assertIn("Invalid JSON", json.loads(body)["error"])

    def test_empty_name_is_rejected(self):
        status, _, body = self.request(
            "/api/analyze",
            method="POST",
            payload={"name": " ", "attendance": 80, "testMarks": 80, "assignments": 80},
        )
        self.assertEqual(status, 400)
        self.assertIn("name", json.loads(body)["error"].lower())

    def test_non_numeric_metric_is_rejected(self):
        status, _, body = self.request(
            "/api/analyze",
            method="POST",
            payload={"name": "Test", "attendance": "many", "testMarks": 80, "assignments": 80},
        )
        self.assertEqual(status, 400)
        self.assertIn("numeric", json.loads(body)["error"])

    def test_out_of_range_metric_is_rejected(self):
        status, _, body = self.request(
            "/api/analyze",
            method="POST",
            payload={"name": "Test", "attendance": 101, "testMarks": 80, "assignments": 80},
        )
        self.assertEqual(status, 400)
        self.assertIn("between 0 and 100", json.loads(body)["error"])

    def test_valid_request_uses_local_fallback_without_api_key(self):
        payload = {"name": "Fallback Student", "attendance": 97, "testMarks": 88, "assignments": 90}
        with patch.object(server, "get_gemini_api_key", return_value=""):
            status, _, body = self.request("/api/analyze", method="POST", payload=payload)
        result = json.loads(body)
        self.assertEqual(status, 200)
        self.assertEqual(result["source"], "local")
        self.assertEqual(result["riskLevel"], "Low")
        self.assertEqual(len(result["suggestions"]), 3)
        self.assertEqual(len(result["studyPlan"]), 3)

    def test_gemini_failure_uses_local_fallback(self):
        payload = {"name": "Fallback Student", "attendance": 45, "testMarks": 38, "assignments": 40}
        with patch.object(server, "get_gemini_api_key", return_value="test-key"), patch.object(
            server, "call_gemini_api", side_effect=urllib.error.URLError("offline")
        ):
            status, _, body = self.request("/api/analyze", method="POST", payload=payload)
        result = json.loads(body)
        self.assertEqual(status, 200)
        self.assertEqual(result["source"], "local")
        self.assertEqual(result["riskLevel"], "High")
        self.assertIn("fallbackReason", result)


if __name__ == "__main__":
    unittest.main(verbosity=2)
