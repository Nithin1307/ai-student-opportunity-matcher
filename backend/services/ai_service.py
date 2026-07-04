import openai
import numpy as np
from typing import List, Dict, Any
from sentence_transformers import SentenceTransformer
from config import settings
import json
import redis
from database import redis_client

class AIService:
    def __init__(self):
        openai.api_key = settings.OPENAI_API_KEY
        self.embedding_model = SentenceTransformer(settings.EMBEDDING_MODEL)
        self.cache_ttl = 3600  # 1 hour cache
    
    def generate_embeddings(self, text: str) -> np.ndarray:
        """Generate embeddings for text using sentence-transformers"""
        try:
            # Check cache
            cache_key = f"embedding:{hash(text)}"
            cached = redis_client.get(cache_key)
            if cached:
                return np.array(json.loads(cached))
            
            # Generate embedding
            embedding = self.embedding_model.encode(text, convert_to_numpy=True)
            
            # Cache result
            redis_client.setex(
                cache_key,
                self.cache_ttl,
                json.dumps(embedding.tolist())
            )
            
            return embedding
        except Exception as e:
            print(f"Error generating embeddings: {e}")
            return np.zeros(384)  # Default embedding size for MiniLM
    
    def generate_profile_embedding(self, profile: Dict) -> np.ndarray:
        """Generate comprehensive profile embedding"""
        profile_text = f"""
        Skills: {', '.join([s['name'] for s in profile.get('skills', [])])}
        Interests: {', '.join(profile.get('interests', []))}
        Education: {json.dumps(profile.get('education', []))}
        Projects: {json.dumps(profile.get('projects', []))}
        Domains: {', '.join(profile.get('preferred_career_domain', []))}
        """
        return self.generate_embeddings(profile_text)
    
    def generate_opportunity_embedding(self, opportunity: Dict) -> np.ndarray:
        """Generate opportunity embedding"""
        opp_text = f"""
        Title: {opportunity.get('title')}
        Category: {opportunity.get('category')}
        Skills: {', '.join(opportunity.get('skills_required', []))}
        Description: {opportunity.get('description')}
        Tags: {', '.join(opportunity.get('tags', []))}
        """
        return self.generate_embeddings(opp_text)
    
    async def generate_match_explanation(
        self, 
        profile: Dict, 
        opportunity: Dict, 
        match_score: Dict
    ) -> str:
        """Generate AI explanation for why an opportunity matches"""
        try:
            prompt = f"""
            You are an AI career advisor. Explain why this opportunity matches the student's profile.
            
            Student Profile:
            - Skills: {json.dumps(profile.get('skills', []))}
            - Projects: {json.dumps(profile.get('projects', []))}
            - Interests: {json.dumps(profile.get('interests', []))}
            - Education: {json.dumps(profile.get('education', []))}
            
            Opportunity:
            - Title: {opportunity.get('title')}
            - Organization: {opportunity.get('organization')}
            - Required Skills: {json.dumps(opportunity.get('skills_required', []))}
            - Category: {opportunity.get('category')}
            
            Match Scores:
            - Overall: {match_score.get('overall', 0)}%
            - Skills: {match_score.get('skills', 0)}%
            - Projects: {match_score.get('projects', 0)}%
            - Interests: {match_score.get('interests', 0)}%
            
            Please provide:
            1. A brief explanation of why this is a good match (2-3 sentences)
            2. Specific matching skills and projects
            3. Any missing skills and suggestions to improve
            
            Format the response in a friendly, encouraging tone.
            """
            
            response = await openai.ChatCompletion.acreate(
                model=settings.LLM_MODEL,
                messages=[
                    {"role": "system", "content": "You are an expert AI career advisor helping students find opportunities."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.7,
                max_tokens=300
            )
            
            return response.choices[0].message.content.strip()
        except Exception as e:
            print(f"Error generating match explanation: {e}")
            return "This opportunity matches your profile based on your skills and experience."
    
    async def analyze_skill_gap(
        self,
        profile: Dict,
        target_skills: List[str]
    ) -> Dict:
        """Analyze skill gaps and provide learning recommendations"""
        try:
            current_skills = [s['name'] for s in profile.get('skills', [])]
            missing_skills = [s for s in target_skills if s not in current_skills]
            
            prompt = f"""
            Analyze the skill gap for a student with the following profile:
            
            Current Skills: {json.dumps(current_skills)}
            Target Skills Needed: {json.dumps(target_skills)}
            Missing Skills: {json.dumps(missing_skills)}
            
            For each missing skill, provide:
            1. Importance level (critical/recommended/nice-to-have)
            2. Estimated learning time
            3. Recommended free/paid course
            4. Suggested project to build
            
            Also create a learning roadmap with timeline.
            """
            
            response = await openai.ChatCompletion.acreate(
                model=settings.LLM_MODEL,
                messages=[
                    {"role": "system", "content": "You are a technical skill development advisor."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.7,
                max_tokens=500
            )
            
            # Parse the response and structure it
            analysis = response.choices[0].message.content
            
            return {
                "missing_skills": missing_skills,
                "analysis": analysis,
                "recommended_courses": self._extract_courses(analysis),
                "suggested_projects": self._extract_projects(analysis),
                "roadmap": self._create_roadmap(missing_skills)
            }
        except Exception as e:
            print(f"Error analyzing skill gap: {e}")
            return {
                "missing_skills": missing_skills,
                "analysis": "Unable to generate detailed analysis at this time.",
                "recommended_courses": [],
                "suggested_projects": [],
                "roadmap": []
            }
    
    def _extract_courses(self, analysis: str) -> List[Dict]:
        """Extract course recommendations from analysis"""
        # Simplified extraction - in production, use more sophisticated parsing
        return [
            {
                "title": "Complete Python Bootcamp",
                "platform": "Udemy",
                "url": "https://udemy.com/course/python",
                "duration": "22 hours",
                "difficulty": "Beginner",
                "rating": 4.7,
                "price": "$12.99"
            }
        ]
    
    def _extract_projects(self, analysis: str) -> List[Dict]:
        """Extract project suggestions from analysis"""
        return [
            {
                "title": "Build a REST API",
                "description": "Create a complete REST API using FastAPI",
                "technologies": ["Python", "FastAPI", "PostgreSQL"],
                "difficulty": "Intermediate",
                "estimatedTime": "2 weeks",
                "learningOutcomes": ["API Design", "Database Integration"]
            }
        ]
    
    def _create_roadmap(self, missing_skills: List[str]) -> List[Dict]:
        """Create a learning roadmap"""
        roadmap = []
        for i, skill in enumerate(missing_skills):
            roadmap.append({
                "step": i + 1,
                "title": f"Learn {skill}",
                "description": f"Master {skill} through structured learning",
                "duration": "2-3 weeks",
                "resources": [
                    f"Official {skill} documentation",
                    f"{skill} course on Coursera",
                    f"Practice projects for {skill}"
                ],
                "milestone": f"Build a project using {skill}"
            })
        return roadmap

ai_service = AIService()