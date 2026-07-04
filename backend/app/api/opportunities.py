from fastapi import APIRouter, Query
from typing import Optional

router = APIRouter()

@router.get("/")
async def get_opportunities(
    page: int = Query(1),
    limit: int = Query(20),
    category: Optional[str] = None,
    remote: Optional[bool] = None,
    search: Optional[str] = None
):
    opportunities = [
        {
            "id": "opp_1",
            "title": "Software Engineering Intern",
            "organization": "Google",
            "organizationLogo": None,
            "category": "internship",
            "description": "Join Google as a software engineering intern.",
            "skillsRequired": ["Python", "JavaScript", "React"],
            "eligibility": "CS student",
            "deadline": "2024-12-31",
            "duration": "3 months",
            "stipend": "$8000/month",
            "location": "Mountain View, CA",
            "remote": True,
            "tags": ["tech", "software"],
            "applyUrl": "https://careers.google.com",
            "difficulty": "intermediate",
            "status": "active",
            "views": 150,
            "applications": 45
        },
        {
            "id": "opp_2",
            "title": "ML Research Fellowship",
            "organization": "Stanford",
            "organizationLogo": None,
            "category": "research",
            "description": "Research fellowship in machine learning.",
            "skillsRequired": ["Python", "TensorFlow", "PyTorch"],
            "eligibility": "Graduate student",
            "deadline": "2024-11-15",
            "duration": "6 months",
            "stipend": "$5000/month",
            "location": "Stanford, CA",
            "remote": False,
            "tags": ["research", "ML", "AI"],
            "applyUrl": "https://stanford.edu",
            "difficulty": "advanced",
            "status": "active",
            "views": 89,
            "applications": 23
        }
    ]
    return opportunities

@router.get("/{opportunity_id}")
async def get_opportunity(opportunity_id: str):
    return {
        "id": opportunity_id,
        "title": "Software Engineering Intern",
        "organization": "Google",
        "category": "internship",
        "description": "Join Google as a software engineering intern.",
        "skillsRequired": ["Python", "JavaScript"],
        "eligibility": "CS student",
        "deadline": "2024-12-31",
        "duration": "3 months",
        "location": "Mountain View, CA",
        "remote": True,
        "tags": ["tech"],
        "applyUrl": "https://careers.google.com",
        "difficulty": "intermediate",
        "status": "active"
    }

@router.post("/{opportunity_id}/save")
async def save_opportunity(opportunity_id: str, user_id: str):
    return {"message": "Saved", "saved": True}

@router.get("/saved/list")
async def get_saved_opportunities(
    user_id: str,
    page: int = Query(1),
    limit: int = Query(20)
):
    return [
        {
            "id": "opp_1",
            "title": "Software Engineering Intern",
            "organization": "Google",
            "category": "internship",
            "deadline": "2024-12-31",
            "location": "Mountain View, CA",
            "remote": True,
            "status": "active"
        }
    ]