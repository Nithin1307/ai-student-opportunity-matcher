from fastapi import APIRouter, Query
from app.services.live_jobs_service import live_jobs_service
from database import SessionLocal
from app.models.user import Opportunity, StudentProfile
from datetime import datetime

router = APIRouter()

@router.get("/fetch-for-student")
async def fetch_for_student(user_id: str = Query(...)):
    """Fetch LinkedIn jobs based on student's extracted skills"""
    
    db = SessionLocal()
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user_id).first()
    
    if not profile or not profile.skills:
        db.close()
        return {"error": "No skills found. Upload resume first.", "total": 0}
    
    # Extract skill names
    skills = []
    for s in profile.skills:
        if isinstance(s, dict):
            skills.append(s.get('name', ''))
        else:
            skills.append(str(s))
    
    skills = [s for s in skills if s][:5]
    print(f"\n🔍 Fetching LinkedIn jobs for skills: {skills}")
    
    # Search LinkedIn with student's skills
    jobs = await live_jobs_service.search_linkedin_for_skills(skills, limit=30)
    
    if not jobs:
        db.close()
        return {
            "message": f"No jobs found for skills: {skills}", 
            "total": 0, 
            "skills_searched": skills
        }
    
    # Save to database
    saved = 0
    for job in jobs:
        existing = db.query(Opportunity).filter(
            Opportunity.source_id == job["source_id"]
        ).first()
        
        if not existing:
            db.add(Opportunity(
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
                source="linkedin",
                source_id=job["source_id"]
            ))
            saved += 1
    
    db.commit()
    
    # Count by category
    internships = len([j for j in jobs if j['category'] == 'internship'])
    hackathons = len([j for j in jobs if j['category'] == 'hackathon'])
    
    db.close()
    
    print(f"✅ Saved {saved} new LinkedIn jobs for skills: {skills}")
    
    return {
        "message": f"Found {len(jobs)} LinkedIn jobs for your skills",
        "total": len(jobs),
        "saved": saved,
        "internships": internships,
        "hackathons": hackathons,
        "skills_searched": skills
    }

@router.get("/fetch-linkedin")
async def fetch_linkedin_jobs():
    """Default fetch with common skills"""
    
    skills = ["Python", "Java", "JavaScript", "React", "Machine Learning"]
    print(f"\n🔍 Default LinkedIn fetch with skills: {skills}")
    
    jobs = await live_jobs_service.search_linkedin_for_skills(skills, limit=40)
    
    if not jobs:
        return {"message": "No jobs found", "total": 0}
    
    db = SessionLocal()
    saved = 0
    
    for job in jobs:
        existing = db.query(Opportunity).filter(
            Opportunity.source_id == job["source_id"]
        ).first()
        
        if not existing:
            db.add(Opportunity(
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
                source="linkedin",
                source_id=job["source_id"]
            ))
            saved += 1
    
    db.commit()
    db.close()
    
    print(f"✅ Saved {saved} jobs from default LinkedIn fetch")
    
    return {
        "message": f"Saved {saved} jobs",
        "total": len(jobs),
        "saved": saved
    }

@router.get("/stats")
async def get_stats():
    """Get database statistics"""
    db = SessionLocal()
    try:
        total = db.query(Opportunity).count()
        active = db.query(Opportunity).filter(
            Opportunity.status.in_(['active', 'new'])
        ).count()
        internships = db.query(Opportunity).filter(
            Opportunity.category == 'internship'
        ).count()
        hackathons = db.query(Opportunity).filter(
            Opportunity.category == 'hackathon'
        ).count()
        linkedin = db.query(Opportunity).filter(
            Opportunity.source == 'linkedin'
        ).count()
        
        return {
            "total": total,
            "active": active,
            "internships": internships,
            "hackathons": hackathons,
            "linkedin": linkedin
        }
    finally:
        db.close()

@router.get("/clear-database")
async def clear_database():
    """Clear all opportunities from database"""
    db = SessionLocal()
    try:
        count = db.query(Opportunity).count()
        db.query(Opportunity).delete()
        db.commit()
        return {"message": f"Deleted {count} opportunities", "deleted": count}
    except Exception as e:
        db.rollback()
        return {"error": str(e)}
    finally:
        db.close()

@router.get("/health")
async def health():
    """Health check"""
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat()
    }