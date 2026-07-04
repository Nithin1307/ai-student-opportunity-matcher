from google import genai
from config import settings
import json
from typing import Dict, List

class GeminiService:
    def __init__(self):
        self.client = genai.Client(api_key=settings.GEMINI_API_KEY)
    
    async def extract_resume_data(self, resume_text: str) -> Dict:
        prompt = f"""
        Extract the following from this resume. Return ONLY valid JSON.
        
        Resume: {resume_text[:8000]}
        
        Return JSON with these fields:
        skills (list of {{name, level, category}}), 
        education (list of {{institution, degree, field, startYear, endYear}}),
        projects (list of {{title, description, technologies}}),
        certifications (list of {{name, issuer, date}}),
        experience (list of {{company, role, duration, description}}),
        interests (list of strings),
        languages (list of {{name, proficiency}}),
        summary (2-3 sentence professional summary)
        """
        
        try:
            response = self.client.models.generate_content(
                model='gemini-2.0-flash',
                contents=prompt
            )
            
            text = response.text
            start = text.find('{')
            end = text.rfind('}') + 1
            if start >= 0 and end > start:
                return json.loads(text[start:end])
            return self._get_default_extraction()
        except Exception as e:
            print(f"Gemini error: {e}")
            return self._get_default_extraction()
    
    async def analyze_skill_gap(self, profile_skills: List[str], required_skills: List[str]) -> Dict:
        prompt = f"""
        Analyze skill gap and provide learning recommendations.
        Current Skills: {', '.join(profile_skills)}
        Required Skills: {', '.join(required_skills)}
        
        Return JSON with: missing_skills, courses, projects, roadmap, total_learning_time
        """
        
        try:
            response = self.client.models.generate_content(
                model='gemini-2.0-flash',
                contents=prompt
            )
            text = response.text
            start = text.find('{')
            end = text.rfind('}') + 1
            if start >= 0 and end > start:
                return json.loads(text[start:end])
            return self._get_default_gap_analysis()
        except Exception as e:
            return self._get_default_gap_analysis()
    
    async def generate_match_explanation(self, profile: Dict, opportunity: Dict, match_score: float) -> str:
        prompt = f"Explain why this candidate matches the opportunity. Profile skills: {profile.get('skills', [])}. Opportunity: {opportunity.get('title')}. Match: {match_score}%"
        
        try:
            response = self.client.models.generate_content(
                model='gemini-2.0-flash',
                contents=prompt
            )
            return response.text.strip()
        except:
            return f"Matches {match_score}% based on your skills."
    
    async def generate_profile_summary(self, profile: Dict) -> str:
        try:
            return "Experienced professional with strong technical skills."
        except:
            return "Professional profile"
    
    def _get_default_extraction(self) -> Dict:
        return {
            "skills": [],
            "education": [],
            "projects": [],
            "certifications": [],
            "experience": [],
            "interests": [],
            "languages": [{"name": "English", "proficiency": "fluent"}],
            "summary": "Professional profile"
        }
    
    def _get_default_gap_analysis(self) -> Dict:
        return {
            "missing_skills": [],
            "courses": [],
            "projects": [],
            "roadmap": [],
            "total_learning_time": "2-4 weeks"
        }

gemini_service = GeminiService()