import numpy as np
from typing import List, Dict
import faiss
from config import settings
from services.ai_service import ai_service
import json
import pickle
import os

class RecommendationEngine:
    def __init__(self):
        self.dimension = 384  # MiniLM embedding dimension
        self.index_path = settings.FAISS_INDEX_PATH
        
        # Initialize or load FAISS index
        if os.path.exists(f"{self.index_path}.index"):
            self.index = faiss.read_index(f"{self.index_path}.index")
        else:
            self.index = faiss.IndexFlatL2(self.dimension)
            os.makedirs(os.path.dirname(self.index_path), exist_ok=True)
    
    def add_opportunities(self, opportunities: List[Dict]):
        """Add opportunities to FAISS index"""
        embeddings = []
        ids = []
        
        for opp in opportunities:
            embedding = ai_service.generate_opportunity_embedding(opp)
            embeddings.append(embedding)
            ids.append(opp['id'])
        
        if embeddings:
            embeddings_array = np.array(embeddings).astype('float32')
            self.index.add(embeddings_array)
            
            # Save index
            faiss.write_index(self.index, f"{self.index_path}.index")
            
            # Save ID mapping
            with open(f"{self.index_path}_ids.pkl", 'wb') as f:
                pickle.dump(ids, f)
    
    def search_similar(self, profile_embedding: np.ndarray, k: int = 10) -> List[tuple]:
        """Search for similar opportunities"""
        if self.index.ntotal == 0:
            return []
        
        query = profile_embedding.reshape(1, -1).astype('float32')
        distances, indices = self.index.search(query, k)
        
        results = []
        for i in range(len(indices[0])):
            similarity_score = 1 / (1 + distances[0][i])  # Convert distance to similarity
            results.append((int(indices[0][i]), float(similarity_score)))
        
        return results
    
    def calculate_match_scores(
        self,
        profile: Dict,
        opportunity: Dict
    ) -> Dict:
        """Calculate detailed match scores"""
        scores = {}
        
        # Skills match
        profile_skills = set(s['name'].lower() for s in profile.get('skills', []))
        required_skills = set(s.lower() for s in opportunity.get('skills_required', []))
        if required_skills:
            scores['skills'] = len(profile_skills & required_skills) / len(required_skills) * 100
        else:
            scores['skills'] = 50
        
        # Projects match
        profile_tech = set()
        for project in profile.get('projects', []):
            profile_tech.update(t.lower() for t in project.get('technologies', []))
        if profile_tech and required_skills:
            scores['projects'] = len(profile_tech & required_skills) / len(required_skills) * 100
        else:
            scores['projects'] = 30
        
        # Interests match
        profile_interests = set(i.lower() for i in profile.get('interests', []))
        opportunity_tags = set(t.lower() for t in opportunity.get('tags', []))
        if opportunity_tags:
            scores['interests'] = len(profile_interests & opportunity_tags) / len(opportunity_tags) * 100
        else:
            scores['interests'] = 40
        
        # Education match (simplified)
        scores['education'] = 60  # Default score
        
        # Experience match
        scores['experience'] = 50  # Default score
        
        # Overall weighted score
        weights = {
            'skills': 0.4,
            'projects': 0.2,
            'interests': 0.2,
            'education': 0.1,
            'experience': 0.1
        }
        
        scores['overall'] = sum(
            scores[key] * weights[key] 
            for key in weights
        )
        
        return scores
    
    async def get_recommendations(
        self,
        profile: Dict,
        opportunities: List[Dict],
        top_k: int = 10
    ) -> List[Dict]:
        """Get personalized recommendations with explanations"""
        profile_embedding = ai_service.generate_profile_embedding(profile)
        
        recommendations = []
        
        for opp in opportunities[:50]:  # Process top 50 for performance
            scores = self.calculate_match_scores(profile, opp)
            
            if scores['overall'] > 30:  # Filter low matches
                explanation = await ai_service.generate_match_explanation(
                    profile, opp, scores
                )
                
                recommendations.append({
                    'opportunity': opp,
                    'match_score': scores,
                    'ai_explanation': explanation,
                    'matching_skills': list(
                        set(s['name'] for s in profile.get('skills', [])) &
                        set(opp.get('skills_required', []))
                    ),
                    'relevant_projects': [
                        p for p in profile.get('projects', [])
                        if any(t in opp.get('skills_required', []) for t in p.get('technologies', []))
                    ],
                    'missing_skills': list(
                        set(opp.get('skills_required', [])) -
                        set(s['name'] for s in profile.get('skills', []))
                    )
                })
        
        # Sort by overall match score
        recommendations.sort(
            key=lambda x: x['match_score']['overall'],
            reverse=True
        )
        
        return recommendations[:top_k]

recommendation_engine = RecommendationEngine()