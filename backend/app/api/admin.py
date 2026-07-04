from fastapi import APIRouter
from app.services.live_jobs_service import live_jobs_service
from database import SessionLocal
from app.models.user import Opportunity
from datetime import datetime

router = APIRouter()

@router.get("/fetch-linkedin")
async def fetch_jobs():
    """Fetch LIVE jobs from RapidAPI + Remotive + LinkedIn India"""
    
    print("\n" + "="*50)
    print("FETCHING LIVE JOBS")
    print("="*50)
    
    keywords = [
        "software intern India",
        "data science intern",
        "machine learning intern",
        "frontend intern",
        "backend intern"
    ]
    
    jobs = await live_jobs_service.fetch_india_jobs(keywords, limit=40)
    
    if not jobs:
        return {"message": "No jobs found", "total": 0}
    
    db = SessionLocal()
    saved = 0
    
    for job in jobs:
        existing = db.query(Opportunity).filter(
            Opportunity.source_id == job["source_id"]
        ).first()
        
        if not existing:
            opportunity = Opportunity(
                title=job["title"],
                organization=job["organization"],
                category=job["category"],
                description=job.get("description", ""),
                skills_required=job.get("skills_required", []),
                eligibility=job.get("eligibility", ""),
                deadline=job.get("deadline", ""),
                duration=job.get("duration", ""),
                stipend=job.get("stipend", ""),
                location=job.get("location", ""),
                remote=job.get("remote", False),
                tags=job.get("tags", []),
                apply_url=job.get("apply_url", ""),
                difficulty=job.get("difficulty", "intermediate"),
                status=job.get("status", "active"),
                source=job.get("source", "linkedin"),
                source_id=job["source_id"]
            )
            db.add(opportunity)
            saved += 1
    
    db.commit()
    db.close()
    
    return {
        "message": "Jobs fetched",
        "total": len(jobs),
        "saved": saved
    }

@router.get("/stats")
async def get_stats():
    db = SessionLocal()
    try:
        total = db.query(Opportunity).count()
        return {"total": total}
    finally:
        db.close()