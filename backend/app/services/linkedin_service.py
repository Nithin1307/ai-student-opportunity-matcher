import httpx
import asyncio
from typing import List, Dict, Optional
from config import settings
from datetime import datetime, timedelta

class LinkedInService:
    def __init__(self):
        self.api_key = settings.LINKEDIN_API_KEY
        self.base_url = "https://api.linkedin.com/v2"
        self.cache = {}
        self.last_refresh = None
    
    async def fetch_jobs(self, keywords: List[str], location: str = "United States", limit: int = 50) -> List[Dict]:
        """Fetch jobs from LinkedIn API"""
        
        # Check cache (valid for 30 minutes)
        cache_key = f"{'_'.join(keywords)}_{location}"
        if cache_key in self.cache:
            cached_data, cached_time = self.cache[cache_key]
            if datetime.now() - cached_time < timedelta(minutes=30):
                return cached_data
        
        # If no API key, return mock data for development
        if not self.api_key or settings.APP_ENV == "development":
            return self._get_mock_jobs(keywords, limit)
        
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            "X-Restli-Protocol-Version": "2.0.0"
        }
        
        jobs = []
        
        async with httpx.AsyncClient() as client:
            for keyword in keywords[:5]:  # Limit to 5 keywords
                try:
                    params = {
                        "keywords": keyword,
                        "location": location,
                        "count": min(limit, 25),
                        "sortBy": "DD"  # Date descending
                    }
                    
                    response = await client.get(
                        f"{self.base_url}/jobSearch",
                        headers=headers,
                        params=params,
                        timeout=10.0
                    )
                    
                    if response.status_code == 200:
                        data = response.json()
                        for job in data.get("elements", []):
                            jobs.append(self._parse_job(job))
                
                except Exception as e:
                    print(f"LinkedIn API error for keyword '{keyword}': {e}")
                    continue
        
        # Cache the results
        self.cache[cache_key] = (jobs, datetime.now())
        self.last_refresh = datetime.now()
        
        return jobs
    
    def _parse_job(self, job_data: Dict) -> Dict:
        """Parse LinkedIn job data into our format"""
        
        return {
            "title": job_data.get("title", "Unknown Position"),
            "organization": job_data.get("companyName", "Unknown Company"),
            "category": self._categorize_job(job_data.get("title", "")),
            "description": job_data.get("description", ""),
            "skills_required": self._extract_skills(job_data),
            "eligibility": job_data.get("seniorityLevel", "Entry Level"),
            "deadline": (datetime.now() + timedelta(days=30)).isoformat(),
            "duration": job_data.get("employmentType", "Full-time"),
            "location": job_data.get("location", "Remote"),
            "remote": "remote" in job_data.get("workplaceTypes", []),
            "tags": job_data.get("industries", []),
            "apply_url": job_data.get("applyUrl", ""),
            "difficulty": self._estimate_difficulty(job_data),
            "status": "active",
            "source": "linkedin",
            "source_id": job_data.get("id", "")
        }
    
    def _categorize_job(self, title: str) -> str:
        """Categorize job based on title"""
        title_lower = title.lower()
        
        if any(word in title_lower for word in ["intern", "internship"]):
            return "internship"
        elif any(word in title_lower for word in ["research", "scientist"]):
            return "research"
        elif any(word in title_lower for word in ["scholarship", "fellow"]):
            return "fellowship"
        elif any(word in title_lower for word in ["hackathon", "contest"]):
            return "hackathon"
        else:
            return "internship"
    
    def _extract_skills(self, job_data: Dict) -> List[str]:
        """Extract skills from job posting"""
        skills = []
        
        # Common tech skills to look for
        common_skills = [
            "Python", "Java", "JavaScript", "React", "Node.js", "SQL", "AWS",
            "Docker", "Kubernetes", "Machine Learning", "Data Science", "TypeScript",
            "C++", "Git", "Agile", "Scrum", "REST API", "GraphQL", "MongoDB"
        ]
        
        description = job_data.get("description", "").lower()
        for skill in common_skills:
            if skill.lower() in description:
                skills.append(skill)
        
        return skills[:10]  # Limit to top 10 skills
    
    def _estimate_difficulty(self, job_data: Dict) -> str:
        """Estimate job difficulty based on seniority"""
        seniority = job_data.get("seniorityLevel", "").lower()
        
        if any(word in seniority for word in ["senior", "lead", "principal"]):
            return "advanced"
        elif any(word in seniority for word in ["mid", "associate"]):
            return "intermediate"
        else:
            return "beginner"
    
    def _get_mock_jobs(self, keywords: List[str], limit: int = 50) -> List[Dict]:
        """Return mock jobs for development"""
        
        mock_jobs = [
            {
                "title": "Software Engineering Intern",
                "organization": "Google",
                "category": "internship",
                "description": "Join Google as a software engineering intern. Work on cutting-edge projects with experienced engineers.",
                "skills_required": ["Python", "JavaScript", "React", "Data Structures", "Algorithms"],
                "eligibility": "Currently pursuing BS/MS in Computer Science",
                "deadline": (datetime.now() + timedelta(days=25)).isoformat(),
                "duration": "3 months",
                "stipend": "$8000/month",
                "location": "Mountain View, CA",
                "remote": True,
                "tags": ["technology", "software", "internet"],
                "apply_url": "https://careers.google.com",
                "difficulty": "intermediate",
                "status": "active",
                "source": "mock"
            },
            {
                "title": "Machine Learning Research Intern",
                "organization": "OpenAI",
                "category": "research",
                "description": "Research internship in machine learning and artificial intelligence.",
                "skills_required": ["Python", "PyTorch", "TensorFlow", "Machine Learning", "Deep Learning"],
                "eligibility": "PhD student in ML/AI related field",
                "deadline": (datetime.now() + timedelta(days=15)).isoformat(),
                "duration": "6 months",
                "stipend": "$10000/month",
                "location": "San Francisco, CA",
                "remote": True,
                "tags": ["AI", "research", "deep learning"],
                "apply_url": "https://openai.com/careers",
                "difficulty": "advanced",
                "status": "active",
                "source": "mock"
            },
            {
                "title": "Frontend Developer Intern",
                "organization": "Meta",
                "category": "internship",
                "description": "Build user interfaces for billions of users. Work with React and modern web technologies.",
                "skills_required": ["JavaScript", "React", "HTML", "CSS", "TypeScript"],
                "eligibility": "Currently enrolled in a degree program",
                "deadline": (datetime.now() + timedelta(days=20)).isoformat(),
                "duration": "4 months",
                "stipend": "$7500/month",
                "location": "Remote",
                "remote": True,
                "tags": ["frontend", "web", "react"],
                "apply_url": "https://metacareers.com",
                "difficulty": "intermediate",
                "status": "active",
                "source": "mock"
            },
            {
                "title": "Data Science Fellowship",
                "organization": "Stanford University",
                "category": "fellowship",
                "description": "Research fellowship focusing on data science and statistical analysis.",
                "skills_required": ["Python", "R", "SQL", "Statistics", "Machine Learning"],
                "eligibility": "Graduate students in STEM fields",
                "deadline": (datetime.now() + timedelta(days=10)).isoformat(),
                "duration": "12 months",
                "stipend": "$5000/month",
                "location": "Stanford, CA",
                "remote": False,
                "tags": ["data science", "research", "academic"],
                "apply_url": "https://stanford.edu",
                "difficulty": "advanced",
                "status": "closing-soon",
                "source": "mock"
            },
            {
                "title": "Hackathon: AI for Good",
                "organization": "Microsoft",
                "category": "hackathon",
                "description": "48-hour hackathon to build AI solutions for social good.",
                "skills_required": ["Python", "Azure", "AI/ML", "Team Collaboration"],
                "eligibility": "Open to all students",
                "deadline": (datetime.now() + timedelta(days=5)).isoformat(),
                "duration": "48 hours",
                "stipend": "Prizes worth $50,000",
                "location": "Virtual",
                "remote": True,
                "tags": ["hackathon", "AI", "social impact"],
                "apply_url": "https://microsoft.com/hackathon",
                "difficulty": "intermediate",
                "status": "closing-soon",
                "source": "mock"
            },
            {
                "title": "AWS Cloud Scholarship",
                "organization": "Amazon",
                "category": "scholarship",
                "description": "Scholarship program for students pursuing cloud computing careers.",
                "skills_required": ["AWS", "Cloud Computing", "Linux", "Networking"],
                "eligibility": "Undergraduate students in IT/CS",
                "deadline": (datetime.now() + timedelta(days=30)).isoformat(),
                "duration": "1 year",
                "stipend": "$25000 scholarship",
                "location": "Remote",
                "remote": True,
                "tags": ["cloud", "aws", "scholarship"],
                "apply_url": "https://amazon.com/scholarships",
                "difficulty": "beginner",
                "status": "new",
                "source": "mock"
            }
        ]
        
        return mock_jobs[:limit]

linkedin_service = LinkedInService()