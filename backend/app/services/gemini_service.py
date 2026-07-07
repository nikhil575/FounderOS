import json
import logging
import os
from typing import Any, Optional

import google.generativeai as genai
from ..core.config import settings

logger = logging.getLogger(__name__)

class GeminiService:
    def __init__(self):
        if not settings.GEMINI_API_KEY:
            logger.warning("GEMINI_API_KEY not configured")
            self.model = None
        else:
            genai.configure(api_key=settings.GEMINI_API_KEY)
            self.model = genai.GenerativeModel('gemini-2.5-flash')

    def _upload_file_to_gemini(self, file_path: str):
        """Upload a file to Gemini using File API"""
        try:
            # Check if file exists
            if not os.path.exists(file_path):
                logger.warning(f"File not found: {file_path}")
                return None

            # Upload file to Gemini
            uploaded_file = genai.upload_file(path=file_path)
            logger.info(f"Uploaded file {file_path} to Gemini as {uploaded_file.name}")
            return uploaded_file
        except Exception as e:
            logger.error(f"Failed to upload file to Gemini: {str(e)}")
            return None

    def _delete_gemini_file(self, uploaded_file):
        """Delete an uploaded file from Gemini to clean up"""
        try:
            if uploaded_file:
                genai.delete_file(uploaded_file.name)
                logger.info(f"Deleted Gemini file {uploaded_file.name}")
        except Exception as e:
            logger.warning(f"Failed to delete Gemini file {uploaded_file.name}: {str(e)}")

    @staticmethod
    def _extract_json(text: str) -> Optional[Any]:
        """Parse JSON from a model response, tolerating markdown fences and
        surrounding prose. Returns None when nothing parseable is found."""
        text = text.strip()
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            pass

        json_str = None
        if text.startswith('```'):
            # Markdown code block (```json or generic ```)
            lines = text.split('\n')
            if len(lines) >= 3:
                json_str = '\n'.join(lines[1:-1])
        else:
            # Try to find a JSON object embedded in the text
            start = text.find('{')
            end = text.rfind('}')
            if start != -1 and end != -1 and start < end:
                json_str = text[start:end + 1]

        if json_str:
            try:
                return json.loads(json_str)
            except json.JSONDecodeError:
                pass
        return None

    async def generate_json(self, prompt: str) -> Optional[dict]:
        """Run a prompt expected to return a JSON object.

        Returns the parsed dict, or None when Gemini is not configured, the
        call fails, or the response is not a JSON object — callers must
        handle None with their own fallback.
        """
        if not self.model:
            logger.warning("generate_json called but Gemini is not configured")
            return None
        try:
            response = self.model.generate_content(prompt)
            result = self._extract_json(response.text)
            if isinstance(result, dict):
                return result
            logger.warning("Gemini response was not a JSON object")
            return None
        except Exception as e:
            logger.error(f"Gemini generate_json failed: {str(e)}")
            return None

    async def analyze_launch_readiness(
        self, app_data: dict, memory_context: Optional[str] = None
    ) -> dict:
        """
        Analyze app launch readiness using Gemini AI with File API support
        """
        if not self.model:
            return {
                "error": "Gemini AI not configured",
                "launch_score": 0,
                "issues_found": ["AI service is not configured"],
                "recommendations": ["Configure GEMINI_API_KEY to enable launch analysis"],
                "compliance_risks": [],
                "optimization_opportunities": [],
                "app_store": {"suggestions": []},
                "google_play": {"suggestions": []},
                "reasoning": ["Gemini AI not configured"]
            }

        uploaded_file = None
        try:
            # Check if we have a file to upload to Gemini
            storage_path = app_data.get("storage_path")
            if storage_path and os.path.exists(storage_path):
                logger.info(f"Uploading file {storage_path} to Gemini for analysis")
                uploaded_file = self._upload_file_to_gemini(storage_path)

            # Prepare the prompt content, including persistent AI memory when available
            memory_block = f"\n            {memory_context}\n" if memory_context else ""
            prompt_text = f"""
            As an expert in mobile app launches and store compliance, analyze the following app data for launch readiness:
{memory_block}
            App Data: {app_data}

            Provide analysis in the following JSON format:
            {{
                "launch_score": <score 0-100>,
                "issues_found": [<list of issues>],
                "recommendations": [<list of recommendations>],
                "compliance_risks": [<list of compliance risks>],
                "optimization_opportunities": [<list of optimization opportunities>]
            }}

            Focus on:
            1. Store compliance (Play Store/App Store)
            2. Privacy policy requirements
            3. App metadata quality
            4. Screenshot/assets quality
            5. Permission usage
            6. Description effectiveness
            """

            # Log the prompt being sent to Gemini (for debugging)
            logger.info(f"Sending prompt to Gemini: {prompt_text}")

            # Generate content with file if available, otherwise just text
            if uploaded_file:
                logger.info("Generating content with uploaded file")
                response = self.model.generate_content([prompt_text, uploaded_file])
            else:
                logger.info("Generating content with text only (no file to upload)")
                response = self.model.generate_content(prompt_text)

            # Log the raw response from Gemini (for debugging)
            logger.info(f"Raw response from Gemini: {response.text}")

            # Parse the response, tolerating markdown fences and surrounding prose
            result = self._extract_json(response.text)
            if result is None:
                # If all else fails, return a default response
                result = {
                    "launch_score": 75,  # default score
                    "issues_found": ["AI response parsing failed"],
                    "recommendations": [response.text[:200] + "..."],
                    "compliance_risks": [],
                    "optimization_opportunities": [],
                    "app_store": {"suggestions": []},
                    "google_play": {"suggestions": []},
                    "reasoning": ["AI response parsing failed"]
                }

            # Ensure the required keys for the Action Engine are present
            if isinstance(result, dict):
                # Convert app_store and google_play to dict format if they are lists
                if "app_store" in result and isinstance(result["app_store"], list):
                    result["app_store"] = {"suggestions": result["app_store"]}
                elif "app_store" not in result:
                    result["app_store"] = {"suggestions": []}

                if "google_play" in result and isinstance(result["google_play"], list):
                    result["google_play"] = {"suggestions": result["google_play"]}
                elif "google_play" not in result:
                    result["google_play"] = {"suggestions": []}

                if "reasoning" not in result:
                    result["reasoning"] = ["Analysis from Gemini AI"]
            else:
                # If the result is not a dict, we convert it to a default dict
                result = {
                    "launch_score": 75,  # default score
                    "issues_found": ["AI response parsing failed"],
                    "recommendations": [response.text[:200] + "..."],
                    "compliance_risks": [],
                    "optimization_opportunities": [],
                    "app_store": {"suggestions": []},
                    "google_play": {"suggestions": []},
                    "reasoning": ["AI response parsing failed"]
                }
            return result

        except Exception as e:
            logger.error(f"Error in Gemini analysis: {str(e)}")
            return {
                "error": str(e),
                "launch_score": 0,
                "issues_found": ["Analysis failed"],
                "recommendations": ["Check API connectivity and key validity"],
                "compliance_risks": [],
                "optimization_opportunities": [],
                "app_store": {"suggestions": []},
                "google_play": {"suggestions": []},
                "reasoning": [f"Analysis failed: {str(e)}"]
            }
        finally:
            # Clean up: delete the uploaded file from Gemini
            if uploaded_file:
                self._delete_gemini_file(uploaded_file)

# Global service instance
gemini_service = GeminiService()