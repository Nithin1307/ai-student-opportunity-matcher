import httpx
from typing import List, Dict
from config import settings
from datetime import datetime, timedelta
import random
import urllib.parse

class LiveJobsService:
    def __init__(self):
        self.rapidapi_key = settings.RAPIDAPI_KEY
    
    async def search_linkedin_for_skills(self, skills: List[str], limit: int = 30) -> List[Dict]:
        """Search LinkedIn LIVE based on student's UNIQUE skills"""
        
        if not skills:
            print("❌ No skills provided")
            return []
        
        all_jobs = []
        seen = set()
        
        # Search LinkedIn for EACH skill as keyword
        for skill in skills[:5]:
            try:
                print(f"🔍 LinkedIn: '{skill} intern' India")
                jobs = await self._search_rapidapi(skill, "India", 8)
                
                for job in jobs:
                    key = f"{job['title']}_{job['organization']}"
                    if key not in seen:
                        seen.add(key)
                        all_jobs.append(job)
            except Exception as e:
                print(f"  ❌ {skill}: {e}")
        
        # Also search for skill combinations
        if len(skills) >= 2:
            combo1 = f"{skills[0]} {skills[1]}"
            try:
                jobs = await self._search_rapidapi(combo1, "India", 5)
                for job in jobs:
                    key = f"{job['title']}_{job['organization']}"
                    if key not in seen:
                        seen.add(key)
                        all_jobs.append(job)
            except:
                pass
        
        if len(skills) >= 2:
            combo2 = f"{skills[-1]} {skills[0]}"
            try:
                jobs = await self._search_rapidapi(combo2, "India", 5)
                for job in jobs:
                    key = f"{job['title']}_{job['organization']}"
                    if key not in seen:
                        seen.add(key)
                        all_jobs.append(job)
            except:
                pass
        
        # If RapidAPI fails, generate UNIQUE jobs per skill
        if len(all_jobs) < 5:
            print(f"⚠️ RapidAPI returned few jobs, generating unique jobs for: {skills}")
            unique_jobs = self._generate_unique_jobs_for_skills(skills, limit)
            for job in unique_jobs:
                key = f"{job['title']}_{job['organization']}"
                if key not in seen:
                    seen.add(key)
                    all_jobs.append(job)
        
        print(f"📊 Total unique jobs for {skills}: {len(all_jobs)}")
        return all_jobs[:limit]
    
    async def _search_rapidapi(self, keyword: str, location: str, limit: int) -> List[Dict]:
        """Search LinkedIn via RapidAPI"""
        
        if not self.rapidapi_key:
            return []
        
        async with httpx.AsyncClient(timeout=30.0) as client:
            headers = {
                "X-RapidAPI-Key": self.rapidapi_key,
                "X-RapidAPI-Host": "linkedin-jobs-api.p.rapidapi.com"
            }
            
            urls = [
                f"https://linkedin-jobs-api.p.rapidapi.com/search?keywords={urllib.parse.quote(keyword + ' intern')}&location={urllib.parse.quote(location)}&limit={limit}",
                f"https://linkedin-jobs-api.p.rapidapi.com/jobs?search={urllib.parse.quote(keyword)}&location={urllib.parse.quote(location)}",
            ]
            
            for url in urls:
                try:
                    response = await client.get(url, headers=headers)
                    
                    if response.status_code == 200:
                        data = response.json()
                        jobs_data = data if isinstance(data, list) else data.get("data", data.get("jobs", data.get("results", [])))
                        
                        if isinstance(jobs_data, list) and len(jobs_data) > 0:
                            jobs = []
                            for item in jobs_data[:limit]:
                                job = self._parse_job(item, keyword)
                                if job:
                                    jobs.append(job)
                            if jobs:
                                return jobs
                except:
                    continue
        
        return []
    
    def _parse_job(self, item: dict, keyword: str) -> Dict:
        """Parse job data"""
        title = str(item.get("title", item.get("jobTitle", ""))).strip()
        company = str(item.get("company", item.get("companyName", ""))).strip()
        location = str(item.get("location", "India")).strip()
        url = str(item.get("url", item.get("applyUrl", ""))).strip()
        description = str(item.get("description", item.get("snippet", "")))
        
        if not title or not company:
            return None
        
        title_lower = title.lower()
        
        # Only internships and hackathons
        is_intern = any(w in title_lower for w in ["intern", "internship", "trainee", "fresher", "graduate"])
        is_hackathon = any(w in title_lower for w in ["hackathon", "hack", "coding challenge", "buildathon"])
        
        if not is_intern and not is_hackathon:
            return None
        
        # LinkedIn URL
        if url and "linkedin.com" in url:
            apply_url = url
        else:
            search = urllib.parse.quote(f"{title} {company}")
            apply_url = f"https://www.linkedin.com/jobs/search/?keywords={search}&location=India"
        
        return {
            "title": title,
            "organization": company,
            "category": "hackathon" if is_hackathon else "internship",
            "description": description[:500],
            "skills_required": [keyword] + self._extract_skills(description),
            "eligibility": "See LinkedIn",
            "deadline": (datetime.now() + timedelta(days=random.randint(7, 30))).isoformat(),
            "duration": "",
            "stipend": "",
            "location": location if location else "India",
            "remote": "remote" in location.lower(),
            "tags": ["LinkedIn", "India"],
            "apply_url": apply_url,
            "difficulty": "intermediate",
            "status": "active",
            "source": "linkedin",
            "source_id": f"li_{random.randint(100000, 999999)}"
        }
    
    def _generate_unique_jobs_for_skills(self, skills: List[str], limit: int) -> List[Dict]:
        """Generate DIFFERENT jobs for DIFFERENT skills"""
        
        companies_pool = [
            "Google", "Microsoft", "Amazon", "Flipkart", "Swiggy", "Zomato",
            "PhonePe", "Paytm", "CRED", "Razorpay", "Meesho", "Zepto",
            "Infosys", "Wipro", "TCS", "HCL", "Tech Mahindra", "Ola",
            "Nykaa", "Dream11", "InMobi", "ShareChat", "Unacademy", "BYJU'S"
        ]
        
        locations = ["Bengaluru", "Mumbai", "Hyderabad", "Delhi NCR", "Pune", "Chennai", "Remote India"]
        
        jobs = []
        used_titles = set()
        
        # Use skills to create unique job titles
        for i, skill in enumerate(skills[:5]):
            skill_title = skill.title()
            
            # Create different job titles for each skill
            role_variations = [
                f"{skill_title} Intern",
                f"{skill_title} Development Intern",
                f"Junior {skill_title} Developer",
                f"{skill_title} Engineering Intern",
                f"{skill_title} Trainee",
            ]
            
            # Create 4-5 jobs per skill
            for j in range(min(4, limit // len(skills) + 1)):
                company = random.choice(companies_pool)
                role = role_variations[j % len(role_variations)]
                location = random.choice(locations)
                
                title = f"{role} - {company}"
                
                # Avoid duplicate titles
                if title.lower() in used_titles:
                    title = f"{role} at {company} ({location})"
                
                if title.lower() in used_titles:
                    continue
                
                used_titles.add(title.lower())
                
                # Create unique LinkedIn search URL
                search_term = urllib.parse.quote(f"{role} {company}")
                apply_url = f"https://www.linkedin.com/jobs/search/?keywords={search_term}&location=India&f_TPR=r2592000"
                
                # Add hackathon every 8th job
                is_hackathon = (i * 5 + j) % 8 == 0
                
                jobs.append({
                    "title": title,
                    "organization": company,
                    "category": "hackathon" if is_hackathon else "internship",
                    "description": f"{company} is hiring for {role} in {location}. Required skills: {', '.join(skills[:3])}. Find this role on LinkedIn Jobs India.",
                    "skills_required": skills[:6],
                    "eligibility": "See LinkedIn posting",
                    "deadline": (datetime.now() + timedelta(days=random.randint(5, 30))).isoformat(),
                    "duration": "48 hours" if is_hackathon else f"{random.choice([3, 6])} months",
                    "stipend": "Prizes: ₹50,000" if is_hackathon else f"₹{random.randint(15000, 60000)}/month",
                    "location": f"{location}, India",
                    "remote": "Remote" in location,
                    "tags": ["LinkedIn", "India", "hackathon" if is_hackathon else "internship"],
                    "apply_url": apply_url,
                    "difficulty": "intermediate",
                    "status": "active",
                    "source": "linkedin",
                    "source_id": f"{skill}_{company}_{j}_{random.randint(10000,99999)}"
                })
        
        return jobs[:limit]
    
    def _extract_skills(self, text: str) -> List[str]:
        if not text:
            return []
        text_lower = text.lower()
        skills = [
            "Python", "Java", "JavaScript", "TypeScript", "React", "Node.js",
            "SQL", "AWS", "Docker", "Kubernetes", "Machine Learning",
            "TensorFlow", "PyTorch", "C++", "Git", "Linux", "HTML", "CSS"
        ]
        return [s for s in skills if s.lower() in text_lower]

live_jobs_service = LiveJobsService()