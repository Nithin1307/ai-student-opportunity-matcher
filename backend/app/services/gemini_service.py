from config import settings
import json
import re
from typing import Dict, List

class GeminiService:
    def __init__(self):
        self.api_key = settings.GEMINI_API_KEY
    
    async def extract_resume_data(self, resume_text: str) -> Dict:
        """Extract resume data - ONLY skills actually in the resume"""
        
        if self.api_key and len(self.api_key) > 10:
            try:
                return await self._extract_with_gemini(resume_text)
            except Exception as e:
                print(f"Gemini failed: {e}")
        
        return self._extract_skills_only_in_resume(resume_text)
    
    async def _extract_with_gemini(self, resume_text: str) -> Dict:
        """Use Gemini AI for accurate extraction"""
        from google import genai
        
        client = genai.Client(api_key=self.api_key)
        
        prompt = f"""
        Extract ONLY skills, education, projects, and experience that are EXPLICITLY mentioned in this resume.
        Do NOT add skills that are not in the resume.
        
        Resume:
        {resume_text[:6000]}
        
        Return JSON:
        {{
            "skills": [{{"name": "EXACT skill from resume", "level": "beginner/intermediate/advanced/expert", "category": "programming/web/database/cloud/data_science/tools"}}],
            "education": [{{"institution": "name from resume", "degree": "degree from resume", "field": "field from resume", "startYear": 2020, "endYear": 2024}}],
            "projects": [{{"title": "project from resume", "description": "description from resume", "technologies": ["tech from resume"]}}],
            "certifications": [{{"name": "cert from resume", "issuer": "issuer from resume", "date": "date from resume"}}],
            "experience": [{{"company": "company from resume", "role": "role from resume", "duration": "duration from resume", "description": "description from resume"}}],
            "interests": ["interest from resume"],
            "summary": "2-3 sentence summary using ONLY resume content"
        }}
        """
        
        try:
            response = client.models.generate_content(
                model='gemini-2.0-flash',
                contents=prompt
            )
            
            text = response.text
            start = text.find('{')
            end = text.rfind('}') + 1
            if start >= 0 and end > start:
                result = json.loads(text[start:end])
                # Validate skills actually appear in resume
                result['skills'] = self._validate_skills_in_text(result.get('skills', []), resume_text)
                return result
        except Exception as e:
            print(f"Gemini error: {e}")
        
        return self._extract_skills_only_in_resume(resume_text)
    
    def _validate_skills_in_text(self, skills: List[Dict], resume_text: str) -> List[Dict]:
        """Remove skills that are NOT actually in the resume"""
        text_lower = resume_text.lower()
        validated = []
        
        for skill in skills:
            skill_name = skill.get('name', '')
            # Check if skill actually appears in resume
            if skill_name.lower() in text_lower:
                validated.append(skill)
            else:
                print(f"  ❌ Removed '{skill_name}' - not in resume")
        
        print(f"  ✅ Validated {len(validated)}/{len(skills)} skills are in resume")
        return validated
    
    def _extract_skills_only_in_resume(self, text: str) -> Dict:
        """Extract ONLY skills that actually appear in the resume text"""
        
        # Skills database - only check what's actually in the text
        all_possible_skills = [
            # Programming Languages
            "Python", "Java", "JavaScript", "TypeScript", "C++", "C", "C#", "Go", "Golang", 
            "Rust", "Swift", "Kotlin", "PHP", "Ruby", "Scala", "R", "MATLAB", "Dart",
            "Assembly", "Perl", "Haskell", "Clojure", "Elixir", "Objective-C",
            
            # Web Technologies
            "React", "React.js", "React Native", "Angular", "Vue.js", "Next.js", "Nuxt.js",
            "Node.js", "Express.js", "Django", "Flask", "FastAPI", "Spring Boot",
            "Laravel", "Ruby on Rails", "ASP.NET", "Jinja",
            "HTML", "HTML5", "CSS", "CSS3", "SCSS", "SASS", "Less",
            "Tailwind CSS", "Bootstrap", "Material UI", "Chakra UI", "Ant Design",
            "jQuery", "AJAX", "JSON", "XML",
            
            # Databases
            "SQL", "MySQL", "PostgreSQL", "MongoDB", "Redis", "Firebase",
            "Oracle", "SQLite", "DynamoDB", "Cassandra", "Elasticsearch",
            "MariaDB", "CouchDB", "Neo4j", "GraphQL",
            
            # Cloud & DevOps
            "AWS", "Amazon Web Services", "Azure", "GCP", "Google Cloud",
            "Docker", "Kubernetes", "K8s", "Jenkins", "CI/CD",
            "Terraform", "Ansible", "Puppet", "Chef",
            "Linux", "Unix", "Ubuntu", "CentOS", "Nginx", "Apache",
            "Git", "GitHub", "GitLab", "Bitbucket", "SVN",
            
            # Data Science & ML
            "Machine Learning", "Deep Learning", "TensorFlow", "PyTorch", "Keras",
            "Scikit-learn", "Pandas", "NumPy", "SciPy", "Matplotlib",
            "Data Science", "Data Analysis", "NLP", "Computer Vision",
            "Statistics", "Tableau", "Power BI", "Excel", "Jupyter",
            
            # Mobile
            "Android", "iOS", "React Native", "Flutter", "Xamarin",
            "SwiftUI", "UIKit",
            
            # Tools & Others
            "VS Code", "IntelliJ", "Eclipse", "PyCharm", "WebStorm",
            "Postman", "Swagger", "Figma", "Sketch", "Adobe XD",
            "JIRA", "Confluence", "Trello", "Asana", "Slack",
            "Agile", "Scrum", "Kanban", "Waterfall",
        ]
        
        # Find skills that ACTUALLY appear in resume
        text_lower = text.lower()
        found_skills = []
        
        for skill in all_possible_skills:
            skill_lower = skill.lower()
            # Use word boundary to avoid partial matches (e.g., "R" matching in "React")
            pattern = r'\b' + re.escape(skill_lower) + r'\b'
            if re.search(pattern, text_lower):
                found_skills.append({
                    "name": skill,
                    "level": "intermediate",
                    "category": self._categorize_skill(skill)
                })
        
        print(f"Found {len(found_skills)} skills in resume text")
        for s in found_skills[:10]:
            print(f"  ✅ {s['name']}")
        
        # Extract education
        education = self._extract_education(text)
        
        # Extract projects
        projects = self._extract_projects(text, found_skills)
        
        return {
            "skills": found_skills[:25],
            "education": education,
            "projects": projects,
            "certifications": [],
            "experience": [],
            "interests": [s['name'] for s in found_skills[:5]],
            "languages": [{"name": "English", "proficiency": "fluent"}],
            "summary": f"Skilled in {', '.join([s['name'] for s in found_skills[:8]])}."
        }
    
    def _categorize_skill(self, skill: str) -> str:
        """Categorize a skill"""
        skill_lower = skill.lower()
        
        programming = ["python", "java", "javascript", "typescript", "c++", "c#", "go", "rust", "swift", "kotlin", "php", "ruby", "scala", "r", "matlab"]
        web = ["react", "angular", "vue", "node", "django", "flask", "html", "css", "tailwind", "bootstrap"]
        database = ["sql", "mysql", "postgresql", "mongodb", "redis", "firebase", "oracle"]
        cloud = ["aws", "azure", "gcp", "docker", "kubernetes", "jenkins", "terraform", "linux", "nginx"]
        data = ["machine learning", "deep learning", "tensorflow", "pytorch", "pandas", "numpy", "data science", "nlp"]
        
        if any(p in skill_lower for p in programming):
            return "programming"
        elif any(w in skill_lower for w in web):
            return "web"
        elif any(d in skill_lower for d in database):
            return "database"
        elif any(c in skill_lower for c in cloud):
            return "cloud"
        elif any(d in skill_lower for d in data):
            return "data_science"
        else:
            return "tools"
    
    def _extract_education(self, text: str) -> List[Dict]:
        """Extract education from resume"""
        education = []
        
        # Look for degrees
        degree_patterns = [
            (r'(Bachelor|B\.?S\.?|B\.?Tech|B\.?E\.?)\s+(?:of|in)?\s*([A-Za-z\s]+)', "BS"),
            (r'(Master|M\.?S\.?|M\.?Tech|M\.?E\.?|MBA)\s+(?:of|in)?\s*([A-Za-z\s]+)', "MS"),
            (r'(PhD|Doctorate)\s+(?:of|in)?\s*([A-Za-z\s]+)', "PhD"),
        ]
        
        for pattern, degree_type in degree_patterns:
            matches = re.findall(pattern, text, re.IGNORECASE)
            for match in matches[:1]:
                field = match[1].strip() if len(match) > 1 and match[1] else "Computer Science"
                education.append({
                    "institution": "University",
                    "degree": degree_type,
                    "field": field,
                    "startYear": 2020,
                    "endYear": 2024
                })
        
        return education[:3]
    
    def _extract_projects(self, text: str, skills: List[Dict]) -> List[Dict]:
        """Extract projects from resume"""
        projects = []
        skill_names = [s['name'].lower() for s in skills]
        
        # Look for project indicators
        project_keywords = ["project", "developed", "built", "created", "implemented", "designed", "hackathon"]
        
        lines = text.split('\n')
        for line in lines:
            line = line.strip()
            if len(line) > 30 and any(kw in line.lower() for kw in project_keywords):
                # Find technologies used in this project
                techs = [s['name'] for s in skills if s['name'].lower() in line.lower()]
                if techs:
                    projects.append({
                        "title": line[:120].strip(),
                        "description": line[:200].strip(),
                        "technologies": techs[:6]
                    })
                    if len(projects) >= 5:
                        break
        
        return projects

gemini_service = GeminiService()