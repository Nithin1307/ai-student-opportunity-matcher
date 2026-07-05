from config import settings
import json
import re
from typing import Dict, List

class GeminiService:
    def __init__(self):
        self.api_key = settings.GEMINI_API_KEY
    
    async def extract_resume_data(self, resume_text: str) -> Dict:
        """Extract ONLY what's in the resume"""
        
        if self.api_key and len(self.api_key) > 10:
            try:
                return await self._extract_with_gemini(resume_text)
            except Exception as e:
                print(f"Gemini failed: {e}")
        
        return self._extract_from_resume(resume_text)
    
    async def _extract_with_gemini(self, resume_text: str) -> Dict:
        """Use Gemini then validate strictly"""
        from google import genai
        
        client = genai.Client(api_key=self.api_key)
        
        prompt = f"""
Extract EXACTLY what is written in this resume. Be VERY careful - only include what is explicitly mentioned.

Resume:
{resume_text[:6000]}

CRITICAL RULES:
1. Skills: ONLY skills EXPLICITLY mentioned as words in the resume. Do NOT guess or add skills.
2. Projects: ONLY the MAIN HEADING/TITLE of each project (first line). IGNORE all bullet points, descriptions, tech stacks.
3. Education: institution, degree, field exactly as written
4. Experience: company, role exactly as written

PROJECT EXTRACTION EXAMPLE:
Resume text:
"Expense Tracker API (Flask)
 • Built REST API with JWT authentication
 • Designed database schema
 • Deployed on Render platform"

You should extract ONLY: "Expense Tracker API (Flask)" as the project title.
IGNORE: "Built REST API...", "Designed database...", "Deployed on Render..."

Return ONLY this JSON structure (no other text):
{{
    "skills": [{{"name": "Python", "level": "intermediate", "category": "programming"}}],
    "education": [{{"institution": "MIT", "degree": "Bachelor", "field": "Computer Science", "startYear": 2020, "endYear": 2024}}],
    "projects": [{{"title": "Expense Tracker API (Flask)", "technologies": ["Python", "Flask"]}}],
    "experience": [{{"company": "Google", "role": "Software Intern", "duration": "3 months"}}],
    "summary": "Brief professional summary"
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
                json_str = text[start:end]
                result = json.loads(json_str)
                
                # STRICT validation - remove any skill NOT in resume
                result['skills'] = self._strict_validate_skills(
                    result.get('skills', []), resume_text
                )
                
                # Clean project titles - keep only headings
                result['projects'] = self._clean_project_titles(
                    result.get('projects', [])
                )
                
                print(f"Gemini: {len(result.get('skills',[]))} skills, {len(result.get('projects',[]))} projects")
                return result
            else:
                print("Gemini: No JSON found in response")
                
        except Exception as e:
            print(f"Gemini error: {e}")
        
        return self._extract_from_resume(resume_text)
    
    def _strict_validate_skills(self, skills: List[Dict], resume_text: str) -> List[Dict]:
        """STRICT validation - only keep skills actually present as words in resume"""
        text_lower = resume_text.lower()
        text_words = set(re.findall(r'\b[a-z+#.]+', text_lower))
        
        validated = []
        removed = []
        
        for skill in skills:
            skill_name = skill.get('name', '').strip()
            if not skill_name:
                continue
            
            skill_lower = skill_name.lower()
            
            # Check multiple ways
            found = False
            
            # Check 1: Exact word match
            if skill_lower in text_words:
                found = True
            
            # Check 2: Multi-word skill (e.g., "Machine Learning")
            elif ' ' in skill_lower:
                if skill_lower in text_lower:
                    found = True
            
            # Check 3: Common abbreviations
            elif skill_lower == 'js' and ('javascript' in text_words or 'javascript' in text_lower):
                found = True
            elif skill_lower == 'ts' and ('typescript' in text_words or 'typescript' in text_lower):
                found = True
            elif skill_lower == 'aws' and ('amazon web services' in text_lower):
                found = True
            
            if found:
                validated.append(skill)
            else:
                removed.append(skill_name)
        
        if removed:
            print(f"  ❌ Removed (not in resume): {', '.join(removed)}")
        if validated:
            print(f"  ✅ Validated skills: {', '.join([s['name'] for s in validated])}")
        
        return validated
    
    def _clean_project_titles(self, projects: List[Dict]) -> List[Dict]:
        """Keep only project HEADINGS - not bullet points or descriptions"""
        cleaned = []
        for proj in projects:
            title = str(proj.get('title', '')).strip()
            if not title or len(title) < 5:
                continue
            
            # Take only first line
            if '\n' in title:
                title = title.split('\n')[0]
            
            # Limit length - headings should be short
            if len(title) > 100:
                title = title[:100].rsplit(' ', 1)[0]
            
            # Skip lines that start with bullet characters
            if any(title.startswith(c) for c in ['•', '-', '*', '○', '>', '|', '', '']):
                continue
            
            # Skip description lines (start with action verbs)
            action_verbs = ['built', 'created', 'developed', 'designed', 'implemented',
                          'deployed', 'used', 'managed', 'worked', 'tested', 'wrote']
            first_word = title.split()[0].lower() if title.split() else ''
            if first_word in action_verbs:
                continue
            
            # Skip non-project lines
            skip_words = ['experience', 'education', 'skill', 'certification', 
                         'contact', 'reference', 'phone', 'email', 'github', 'linkedin']
            if any(w in title.lower() for w in skip_words):
                continue
            
            # Clean the title
            title = title.strip().rstrip('.,;:-|/\\')
            
            if len(title) >= 5:
                cleaned.append({
                    "title": title,
                    "technologies": proj.get('technologies', [])[:6]
                })
        
        return cleaned[:5]
    
    def _extract_from_resume(self, text: str) -> Dict:
        """Pattern-based extraction with strict validation"""
        
        text_words = set(re.findall(r'\b[a-z+#.]+', text.lower()))
        
        # Define all possible skills
        skills_db = {
            "programming": ["Python", "Java", "JavaScript", "TypeScript", "C++", "C", "C#", 
                          "Go", "Golang", "Rust", "Swift", "Kotlin", "PHP", "Ruby", "Scala", 
                          "R", "MATLAB", "Dart", "Perl", "Haskell", "Objective-C", "Bash", "Shell"],
            "web": ["React", "React.js", "React Native", "Angular", "Vue.js", "Next.js", 
                   "Node.js", "Express.js", "Django", "Flask", "FastAPI", "Spring Boot", 
                   "Spring", "Laravel", "HTML", "HTML5", "CSS", "CSS3", "SCSS", "SASS", 
                   "Tailwind", "Tailwind CSS", "Bootstrap", "Material UI", "jQuery", 
                   "Redux", "GraphQL", "REST API", "REST", "AJAX", "JSON", "XML", "JWT"],
            "database": ["SQL", "MySQL", "PostgreSQL", "MongoDB", "Redis", "Firebase", 
                        "Firestore", "Oracle", "SQLite", "DynamoDB", "Cassandra", 
                        "Elasticsearch", "MariaDB", "Neo4j", "Supabase"],
            "cloud": ["AWS", "Amazon Web Services", "Azure", "GCP", "Google Cloud", 
                     "Docker", "Kubernetes", "K8s", "Jenkins", "CI/CD", "Terraform", 
                     "Ansible", "Linux", "Unix", "Nginx", "Apache", "Git", "GitHub", 
                     "GitLab", "Bitbucket", "Render"],
            "data_ml": ["Machine Learning", "Deep Learning", "TensorFlow", "PyTorch", 
                       "Keras", "Scikit-learn", "Pandas", "NumPy", "SciPy", "Matplotlib", 
                       "Data Science", "Data Analysis", "NLP", "Computer Vision", "OpenCV", 
                       "Statistics", "Tableau", "Power BI", "Excel", "Jupyter", "NLTK"],
            "mobile": ["Android", "iOS", "React Native", "Flutter", "SwiftUI", "Kotlin"],
            "tools": ["VS Code", "IntelliJ", "Eclipse", "PyCharm", "Postman", "Figma", 
                     "JIRA", "Confluence", "Agile", "Scrum", "Notion", "Slack"]
        }
        
        # Extract skills - STRICT match only
        skills = []
        seen_skills = set()
        
        for category, skill_list in skills_db.items():
            for skill in skill_list:
                skill_lower = skill.lower()
                
                if skill_lower in seen_skills:
                    continue
                
                found = False
                
                # Single word skills
                if ' ' not in skill_lower:
                    if skill_lower in text_words:
                        found = True
                    elif skill_lower == 'react' and ('react.js' in text_words or 'reactjs' in text_words):
                        found = True
                    elif skill_lower == 'node.js' and ('nodejs' in text_words or 'node' in text_words):
                        found = True
                else:
                    # Multi-word skills
                    if skill_lower in text.lower():
                        found = True
                
                if found:
                    seen_skills.add(skill_lower)
                    skills.append({
                        "name": skill,
                        "level": "intermediate",
                        "category": category
                    })
        
        # Extract projects - headings only
        projects = self._extract_project_headings(text, skills)
        
        # Extract education
        education = self._extract_education(text)
        
        # Extract experience
        experience = self._extract_experience(text)
        
        print(f"Extracted: {len(skills)} skills, {len(projects)} projects, {len(education)} edu, {len(experience)} exp")
        for s in skills[:10]:
            print(f"  ✅ {s['name']}")
        for p in projects:
            print(f"  📁 {p['title']}")
        
        return {
            "skills": skills[:25],
            "education": education[:3],
            "projects": projects[:5],
            "certifications": [],
            "experience": experience[:3],
            "interests": [s['name'] for s in skills[:5]],
            "languages": [{"name": "English", "proficiency": "fluent"}],
            "summary": self._generate_summary(skills, education, experience)
        }
    
    def _extract_project_headings(self, text: str, skills: List[Dict]) -> List[Dict]:
        """Extract ONLY project HEADINGS - not bullet points or descriptions"""
        
        projects = []
        skill_names = [s['name'].lower() for s in skills]
        lines = text.split('\n')
        
        in_projects = False
        project_headings = []
        
        for line in lines:
            line_stripped = line.strip()
            if not line_stripped:
                continue
            
            # Detect start of projects section
            if re.match(r'^(PROJECTS?|PROJECT EXPERIENCE|ACADEMIC PROJECTS|PERSONAL PROJECTS|MAJOR PROJECTS?)', 
                       line_stripped, re.IGNORECASE):
                in_projects = True
                continue
            
            # Detect end of projects section
            if in_projects:
                if re.match(r'^(SKILLS?|EDUCATION|EXPERIENCE|CERTIFICATION|ACHIEVEMENT|AWARD|PUBLICATION|LANGUAGE|HOBBI)', 
                           line_stripped, re.IGNORECASE):
                    in_projects = False
                    continue
                
                # SKIP bullet points
                if any(line_stripped.startswith(c) for c in ['•', '-', '*', '○', '', '', '>', '|', '~', '–', '—']):
                    continue
                
                # SKIP lines starting with action verbs (descriptions)
                action_verbs = ['built', 'created', 'developed', 'designed', 'implemented',
                              'deployed', 'used', 'managed', 'worked', 'tested', 'wrote',
                              'added', 'fixed', 'improved', 'optimized', 'integrated', 'setup']
                first_word = line_stripped.split()[0].lower() if line_stripped.split() else ''
                if first_word in action_verbs:
                    continue
                
                # SKIP URLs
                if 'http' in line_stripped or 'www.' in line_stripped or '.com' in line_stripped:
                    continue
                
                # SKIP very long lines (descriptions)
                if len(line_stripped) > 120:
                    continue
                
                # SKIP lines that are just technologies/tools
                if len(line_stripped) < 40 and all(
                    any(tech.lower() in line_stripped.lower() for tech in skill_names[:3]) 
                    for _ in [1] if skill_names
                ):
                    continue
                
                # This looks like a heading
                heading = line_stripped.strip().rstrip('.,;:-|/\\')
                
                if len(heading) >= 5 and not heading.endswith('.'):
                    if heading.lower() not in [h.lower() for h in project_headings]:
                        project_headings.append(heading)
        
        # If no projects found in section, search entire resume
        if not project_headings:
            project_indicators = ['project:', 'project -', 'project :', 'capstone', 'final year project']
            
            for line in lines:
                line_stripped = line.strip()
                if len(line_stripped) > 10 and len(line_stripped) < 100:
                    if any(ind in line_stripped.lower() for ind in project_indicators):
                        heading = line_stripped.split(':')[-1].split('-')[-1].strip()
                        if heading and len(heading) > 3:
                            project_headings.append(heading[:100])
        
        # Build project objects
        for heading in project_headings[:5]:
            techs = [s['name'] for s in skills if s['name'].lower() in heading.lower()]
            projects.append({
                "title": heading,
                "description": "",
                "technologies": techs[:6]
            })
        
        return projects[:5]
    
    def _extract_education(self, text: str) -> List[Dict]:
        """Extract education"""
        education = []
        
        patterns = [
            (r'(Bachelor|B\.?S\.?|B\.?Tech|B\.?E\.?|B\.?A\.?)\s+(?:of|in)?\s*([A-Za-z\s&]+)', "Bachelor"),
            (r'(Master|M\.?S\.?|M\.?Tech|M\.?E\.?|M\.?A\.?|MBA)\s+(?:of|in)?\s*([A-Za-z\s&]+)', "Master"),
            (r'(PhD|Doctorate|Ph\.?D\.?)\s+(?:of|in)?\s*([A-Za-z\s&]+)', "PhD"),
        ]
        
        for pattern, degree_type in patterns:
            matches = re.findall(pattern, text, re.IGNORECASE)
            for match in matches[:1]:
                field = match[1].strip() if len(match) > 1 and match[1].strip() else "Computer Science"
                education.append({
                    "institution": self._find_institution(text) or "University",
                    "degree": degree_type,
                    "field": field,
                    "startYear": 2020,
                    "endYear": 2024
                })
        
        return education[:3]
    
    def _find_institution(self, text: str) -> str:
        """Find institution name"""
        patterns = [
            r'([A-Za-z\s&]+)\s+(?:University|College|Institute)',
            r'(?:University|College|Institute)\s+(?:of\s+)?([A-Za-z\s&]+)',
        ]
        for pattern in patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                return match.group(0).strip()
        return ""
    
    def _extract_experience(self, text: str) -> List[Dict]:
        """Extract work experience"""
        experience = []
        
        exp_match = re.search(
            r'(?:EXPERIENCE|WORK|EMPLOYMENT|INTERNSHIP)(.*?)(?:PROJECT|EDUCATION|SKILL|CERTIFICATION|$)', 
            text, re.IGNORECASE | re.DOTALL
        )
        
        if exp_match:
            exp_text = exp_match.group(1)
            lines = [l.strip() for l in exp_text.split('\n') if l.strip() and len(l.strip()) > 3]
            
            for i, line in enumerate(lines[:6]):
                # Skip bullets and descriptions
                if line.startswith(('•', '-', '*', '')):
                    continue
                
                if len(line) < 80 and not line.startswith(('http', 'www')):
                    role = ""
                    if i + 1 < len(lines) and len(lines[i + 1]) > 3:
                        next_line = lines[i + 1]
                        if not next_line.startswith(('•', '-', '*')):
                            role = next_line[:80]
                    
                    experience.append({
                        "company": line,
                        "role": role,
                        "duration": ""
                    })
        
        return experience[:3]
    
    def _generate_summary(self, skills: List[Dict], education: List[Dict], experience: List[Dict]) -> str:
        """Generate a simple summary"""
        parts = []
        
        skill_names = [s['name'] for s in skills[:5]]
        if skill_names:
            parts.append(f"Skilled in {', '.join(skill_names[:4])}")
        
        if education:
            edu = education[0]
            parts.append(f"{edu.get('degree','')} in {edu.get('field','')}")
        
        if experience:
            exp = experience[0]
            parts.append(f"Experience at {exp.get('company','')}")
        
        return ". ".join(parts) + "." if parts else "Dedicated professional."

gemini_service = GeminiService()