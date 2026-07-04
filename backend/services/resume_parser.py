import PyPDF2
import pdfplumber
import spacy
import re
from typing import Dict, List
import openai
from config import settings

class ResumeParser:
    def __init__(self):
        self.nlp = spacy.load("en_core_web_sm")
        openai.api_key = settings.OPENAI_API_KEY
        
        # Common skills database
        self.common_skills = {
            'python', 'java', 'javascript', 'typescript', 'react', 'node.js',
            'machine learning', 'data science', 'aws', 'docker', 'kubernetes',
            'sql', 'git', 'agile', 'scrum', 'tensorflow', 'pytorch',
            'c++', 'c#', '.net', 'angular', 'vue.js', 'django', 'flask',
            'fastapi', 'mongodb', 'postgresql', 'redis', 'graphql',
            'rest api', 'microservices', 'ci/cd', 'devops', 'linux'
        }
    
    async def parse(self, pdf_content: bytes) -> Dict:
        """Parse PDF resume and extract structured data"""
        
        # Extract text from PDF
        text = self._extract_text(pdf_content)
        
        # Use GPT-4 to extract structured information
        extracted_data = await self._extract_with_ai(text)
        
        return extracted_data
    
    def _extract_text(self, pdf_content: bytes) -> str:
        """Extract text from PDF"""
        text = ""
        try:
            with pdfplumber.open(pdf_content) as pdf:
                for page in pdf.pages:
                    text += page.extract_text() or ""
        except:
            # Fallback to PyPDF2
            try:
                pdf_reader = PyPDF2.PdfReader(pdf_content)
                for page in pdf_reader.pages:
                    text += page.extract_text()
            except:
                text = "Unable to extract text from PDF"
        
        return text
    
    async def _extract_with_ai(self, text: str) -> Dict:
        """Use AI to extract structured information from resume text"""
        
        prompt = f"""
        Extract the following information from this resume. Return as JSON.
        
        Resume Text:
        {text[:4000]}  # Limit to first 4000 characters
        
        Extract:
        1. Skills (list of objects with name, level, category)
        2. Education (list of objects with institution, degree, field, startYear, endYear, gpa if available)
        3. Projects (list of objects with title, description, technologies used)
        4. Certifications (list of objects with name, issuer, date)
        5. Work Experience (list of objects with company, role, duration, description)
        6. Interests (list of strings)
        7. Languages (list of objects with name and proficiency)
        
        Format as valid JSON.
        """
        
        try:
            response = await openai.ChatCompletion.acreate(
                model="gpt-4-turbo-preview",
                messages=[
                    {"role": "system", "content": "You are a resume parsing expert. Extract information accurately."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.3,
                response_format={"type": "json_object"}
            )
            
            import json
            extracted = json.loads(response.choices[0].message.content)
            
            # Validate and clean extracted data
            return self._validate_extracted_data(extracted)
            
        except Exception as e:
            print(f"AI extraction failed: {e}")
            return self._fallback_extraction(text)
    
    def _validate_extracted_data(self, data: Dict) -> Dict:
        """Validate and clean extracted data"""
        
        # Ensure all required fields exist
        validated = {
            'skills': [],
            'education': [],
            'projects': [],
            'certifications': [],
            'experience': [],
            'interests': [],
            'languages': []
        }
        
        # Process skills
        for skill in data.get('skills', []):
            if isinstance(skill, str):
                validated['skills'].append({
                    'name': skill,
                    'level': 'intermediate',
                    'category': self._categorize_skill(skill)
                })
            elif isinstance(skill, dict):
                validated['skills'].append({
                    'name': skill.get('name', ''),
                    'level': skill.get('level', 'intermediate'),
                    'category': skill.get('category', self._categorize_skill(skill.get('name', '')))
                })
        
        # Process education
        for edu in data.get('education', []):
            if isinstance(edu, dict):
                validated['education'].append({
                    'institution': edu.get('institution', ''),
                    'degree': edu.get('degree', ''),
                    'field': edu.get('field', ''),
                    'startYear': edu.get('startYear', 2020),
                    'endYear': edu.get('endYear'),
                    'gpa': edu.get('gpa')
                })
        
        # Process projects
        for proj in data.get('projects', []):
            if isinstance(proj, dict):
                validated['projects'].append({
                    'title': proj.get('title', ''),
                    'description': proj.get('description', ''),
                    'technologies': proj.get('technologies', []) if isinstance(proj.get('technologies'), list) else [proj.get('technologies', '')],
                    'startDate': proj.get('startDate', '2023-01'),
                    'endDate': proj.get('endDate')
                })
        
        # Process certifications
        for cert in data.get('certifications', []):
            if isinstance(cert, dict):
                validated['certifications'].append({
                    'name': cert.get('name', ''),
                    'issuer': cert.get('issuer', ''),
                    'date': cert.get('date', '2023')
                })
        
        # Process interests
        interests = data.get('interests', [])
        if isinstance(interests, list):
            validated['interests'] = [i if isinstance(i, str) else str(i) for i in interests]
        
        # Process languages
        for lang in data.get('languages', []):
            if isinstance(lang, dict):
                validated['languages'].append({
                    'name': lang.get('name', ''),
                    'proficiency': lang.get('proficiency', 'fluent')
                })
        
        return validated
    
    def _categorize_skill(self, skill_name: str) -> str:
        """Categorize a skill"""
        skill_lower = skill_name.lower()
        
        categories = {
            'programming': ['python', 'java', 'javascript', 'typescript', 'c++', 'c#', 'go', 'rust'],
            'web': ['react', 'angular', 'vue', 'html', 'css', 'node.js', 'django', 'flask'],
            'data': ['machine learning', 'data science', 'tensorflow', 'pytorch', 'sql', 'pandas'],
            'devops': ['docker', 'kubernetes', 'aws', 'azure', 'ci/cd', 'jenkins', 'linux'],
            'mobile': ['android', 'ios', 'react native', 'flutter', 'swift', 'kotlin'],
            'soft': ['leadership', 'communication', 'teamwork', 'agile', 'scrum']
        }
        
        for category, skills in categories.items():
            if any(s in skill_lower for s in skills):
                return category
        
        return 'other'
    
    def _fallback_extraction(self, text: str) -> Dict:
        """Fallback extraction using regex and NLP"""
        doc = self.nlp(text)
        
        # Extract skills using keyword matching
        skills = []
        text_lower = text.lower()
        for skill in self.common_skills:
            if skill in text_lower:
                skills.append({
                    'name': skill,
                    'level': 'intermediate',
                    'category': self._categorize_skill(skill)
                })
        
        # Extract education
        education = []
        education_patterns = [
            r'(Bachelor|Master|PhD|B\.?S\.?|M\.?S\.?|B\.?A\.?|M\.?A\.?)\s+(?:of|in)\s+([A-Za-z\s]+)',
            r'(University|College|Institute)\s+of\s+([A-Za-z\s]+)'
        ]
        
        for pattern in education_patterns:
            matches = re.findall(pattern, text, re.IGNORECASE)
            for match in matches:
                education.append({
                    'institution': match[0] if len(match) > 0 else '',
                    'degree': match[1] if len(match) > 1 else '',
                    'field': '',
                    'startYear': 2020,
                    'endYear': 2024
                })
        
        return {
            'skills': skills[:10],  # Limit to top 10 skills
            'education': education[:3],
            'projects': [],
            'certifications': [],
            'experience': [],
            'interests': [ent.text for ent in doc.ents if ent.label_ in ['ORG', 'PRODUCT']][:5],
            'languages': [{'name': 'English', 'proficiency': 'fluent'}]
        }