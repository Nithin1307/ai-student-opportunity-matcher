import httpx
from typing import List, Dict
from config import settings
from datetime import datetime, timedelta
import asyncio
import random
import urllib.parse
import re

class ApifyService:
    def __init__(self):
        self.api_key = settings.APIFY_API_KEY
        self.base_url = "https://api.apify.com/v2"
        # Try multiple actors
        self.actors = [
            "curious_coder~linkedin-jobs-scraper",
            "lhotanok~linkedin-jobs-scraper",
            "zuzka~linkedin-jobs-scraper"
        ]
        self.working_actor = None
    
    async def _get_working_actor(self) -> str:
        """Find which actor works"""
        if self.working_actor:
            return self.working_actor
        
        async with httpx.AsyncClient(timeout=10.0) as client:
            headers = {"Authorization": f"Bearer {self.api_key}"}
            
            for actor in self.actors:
                try:
                    resp = await client.get(f"{self.base_url}/acts/{actor}", headers=headers)
                    if resp.status_code == 200:
                        print(f"✅ Using actor: {actor}")
                        self.working_actor = actor
                        return actor
                except:
                    continue
        
        return self.actors[0]
    
    async def fetch_india_jobs(self, keywords: List[str], limit: int = 30) -> List[Dict]:
        """Fetch LIVE LinkedIn India jobs"""
        
        if not self.api_key:
            print("❌ No Apify API key")
            return []
        
        actor = await self._get_working_actor()
        all_jobs = []
        seen = set()
        
        india_locations = [
            "India", "Bengaluru", "Mumbai", "Hyderabad", "Delhi NCR", 
            "Pune", "Chennai", "Remote India", "Gurgaon"
        ]
        
        for keyword in keywords[:5]:
            for location in india_locations[:2]:
                try:
                    print(f"\n🔍 {keyword} | {location}")
                    jobs = await self._scrape(actor, keyword, location, 8)
                    
                    for job in jobs:
                        key = f"{job.get('title','')}_{job.get('organization','')}"
                        if key not in seen:
                            seen.add(key)
                            all_jobs.append(job)
                            print(f"  ✅ {job['title'][:60]}")
                except Exception as e:
                    print(f"  ❌ {e}")
        
        print(f"\n📊 TOTAL: {len(all_jobs)} India jobs")
        return all_jobs
    
    async def _scrape(self, actor: str, keyword: str, location: str, limit: int) -> List[Dict]:
        """Scrape LinkedIn"""
        
        async with httpx.AsyncClient(timeout=300.0) as client:
            headers = {
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json"
            }
            
            # LinkedIn search URL
            search_url = (
                f"https://www.linkedin.com/jobs/search/?"
                f"keywords={urllib.parse.quote(keyword)}&"
                f"location={urllib.parse.quote(location)}&"
                f"f_TPR=r2592000&f_E=2"
            )
            
            # Try both input formats
            run_input = {
                "urls": [search_url],
                "searchUrl": search_url,
                "maxResults": limit,
                "proxyConfiguration": {"useApifyProxy": True}
            }
            
            run_url = f"{self.base_url}/acts/{actor}/runs"
            resp = await client.post(run_url, json=run_input, headers=headers)
            
            if resp.status_code != 201:
                # Try alternate format
                alt_input = {
                    "searchUrl": search_url,
                    "maxResults": limit
                }
                resp = await client.post(run_url, json=alt_input, headers=headers)
                
                if resp.status_code != 201:
                    print(f"  Error: {resp.status_code}")
                    return []
            
            run_id = resp.json()["data"]["id"]
            print(f"  Run: {run_id[:30]}...")
            
            status_url = f"{self.base_url}/acts/{actor}/runs/{run_id}"
            dataset_url = f"{self.base_url}/acts/{actor}/runs/{run_id}/dataset/items"
            
            for i in range(50):
                await asyncio.sleep(3)
                
                try:
                    sresp = await client.get(status_url, headers=headers)
                    if sresp.status_code != 200:
                        continue
                    
                    status = sresp.json().get("data", {}).get("status", "")
                    
                    if i % 10 == 0:
                        print(f"  ⏳ {status} ({i*3}s)")
                    
                    if status == "SUCCEEDED":
                        iresp = await client.get(dataset_url, headers=headers)
                        if iresp.status_code == 200:
                            items = iresp.json()
                            print(f"  📦 {len(items)} items")
                            
                            jobs = []
                            for item in items:
                                job = self._parse(item, keyword)
                                if job:
                                    jobs.append(job)
                            
                            print(f"  ✅ {len(jobs)} valid")
                            return jobs
                        break
                    elif status in ["FAILED", "ABORTED", "TIMED-OUT"]:
                        print(f"  ❌ {status}")
                        break
                except:
                    continue
            
            return []
    
    def _parse(self, item: dict, keyword: str) -> Dict:
        """Parse job - extract real LinkedIn URL"""
        
        title = str(item.get("title", item.get("positionName", ""))).strip()
        company = str(item.get("companyName", item.get("company", ""))).strip()
        description = str(item.get("description", ""))
        location = str(item.get("location", "India"))
        
        # Get real LinkedIn URL from multiple possible fields
        url = str(
            item.get("url") or 
            item.get("applyUrl") or 
            item.get("linkedinJobUrl") or 
            item.get("linkedinUrl") or
            item.get("externalUrl") or
            ""
        )
        
        job_id = str(item.get("id", item.get("jobId", "")))
        
        if not title or not company:
            return None
        
        title_lower = title.lower()
        
        # Only internships and hackathons
        is_intern = any(w in title_lower for w in [
            "intern", "internship", "trainee", "co-op", "fresher", "graduate"
        ])
        is_hackathon = any(w in title_lower for w in [
            "hackathon", "hack", "coding challenge", "buildathon", "ideathon"
        ])
        
        if not is_intern and not is_hackathon:
            return None
        
        # USE REAL LINKEDIN URL
        if url and "linkedin.com" in url:
            apply_url = url
        elif job_id:
            apply_url = f"https://www.linkedin.com/jobs/view/{job_id}"
        else:
            search = urllib.parse.quote(f"{company} {title}")
            apply_url = f"https://www.linkedin.com/jobs/search/?keywords={search}&location=India"
        
        return {
            "title": self._clean_title(title),
            "organization": company,
            "category": "hackathon" if is_hackathon else "internship",
            "description": description[:500],
            "skills_required": self._extract_skills(description + " " + title),
            "eligibility": "See LinkedIn",
            "deadline": (datetime.now() + timedelta(days=random.randint(7, 25))).isoformat(),
            "duration": "",
            "stipend": "",
            "location": location if location else "India",
            "remote": "remote" in location.lower(),
            "tags": ["LinkedIn", "India"],
            "apply_url": apply_url,
            "difficulty": "intermediate",
            "status": "active",
            "source": "linkedin",
            "source_id": job_id if job_id else str(random.randint(100000, 999999))
        }
    
    def _clean_title(self, title: str) -> str:
        words = title.split()
        result = []
        for w in words:
            if not result or w.lower() != result[-1].lower():
                result.append(w)
        return " ".join(result)
    
    def _extract_skills(self, text: str) -> List[str]:
        text_lower = text.lower() if text else ""
        skills = [
            "Python", "Java", "JavaScript", "TypeScript", "React", "Node.js",
            "SQL", "AWS", "Docker", "Kubernetes", "Machine Learning",
            "TensorFlow", "PyTorch", "C++", "Git", "Linux"
        ]
        found = [s for s in skills if s.lower() in text_lower]
        return found[:10] if found else ["Python", "JavaScript"]

apify_service = ApifyService()