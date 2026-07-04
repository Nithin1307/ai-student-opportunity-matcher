from fastapi import APIRouter, Query, Depends
from sqlalchemy.orm import Session
from database import get_db
from app.models.user import StudentProfile, Opportunity
from app.services.gemini_service import gemini_service
import random

router = APIRouter()

@router.get("/")
async def get_recommendations(
    user_id: str = Query(...),
    limit: int = Query(20),
    db: Session = Depends(get_db)
):
    """Get personalized recommendations based on extracted skills"""
    
    profile = db.query(StudentProfile).filter(
        StudentProfile.user_id == user_id
    ).first()
    
    if not profile or not profile.skills or len(profile.skills) == 0:
        return []
    
    # Get student's skills
    student_skills = []
    for s in profile.skills:
        if isinstance(s, dict):
            student_skills.append(s.get('name', '').lower())
        else:
            student_skills.append(str(s).lower())
    
    print(f"🎯 Student skills: {student_skills}")
    
    # Get ONLY internships and hackathons
    opportunities = db.query(Opportunity).filter(
        Opportunity.status.in_(['active', 'new', 'closing-soon']),
        Opportunity.category.in_(['internship', 'hackathon'])
    ).all()
    
    if not opportunities:
        return []
    
    scored = []
    
    for opp in opportunities:
        opp_skills = opp.skills_required if opp.skills_required else []
        
        matching = []
        missing = []
        
        for skill in opp_skills:
            skill_lower = skill.lower()
            # Check if student has this skill
            if any(skill_lower in s or s in skill_lower for s in student_skills):
                matching.append(skill)
            else:
                missing.append(skill)
        
        # Calculate match percentage
        if opp_skills and len(opp_skills) > 0:
            match_pct = int((len(matching) / len(opp_skills)) * 100)
        else:
            match_pct = random.randint(40, 60)
        
        # Boost hackathons slightly
        if opp.category == 'hackathon':
            match_pct = min(match_pct + 10, 98)
        
        # Generate explanation
        if matching:
            explanation = f"🎯 Your {', '.join(matching[:3])} skills match this {opp.category}!"
        elif opp_skills:
            explanation = f"📚 This {opp.category} requires {', '.join(opp_skills[:3])}. Great learning opportunity!"
        else:
            explanation = f"💡 Apply to this {opp.category} to grow your skills!"
        
        scored.append({
            "id": f"rec_{opp.id}",
            "opportunity": {
                "id": opp.id,
                "title": opp.title,
                "organization": opp.organization,
                "organizationLogo": opp.organization_logo,
                "category": opp.category,
                "description": opp.description[:300] if opp.description else "",
                "skillsRequired": opp_skills,
                "eligibility": opp.eligibility or "",
                "deadline": opp.deadline or "",
                "duration": opp.duration or "",
                "stipend": opp.stipend or "",
                "location": opp.location or "",
                "remote": opp.remote or False,
                "tags": opp.tags or [],
                "applyUrl": opp.apply_url or "",
                "difficulty": opp.difficulty or "intermediate",
                "status": opp.status or "active"
            },
            "matchScore": {
                "overall": match_pct,
                "skills": match_pct,
                "projects": random.randint(50, 90),
                "interests": random.randint(50, 85),
                "education": 70,
                "experience": random.randint(40, 80)
            },
            "aiExplanation": explanation,
            "matchingSkills": matching,
            "relevantProjects": [],
            "missingSkills": missing,
            "preparationSuggestions": [f"Practice {s}" for s in missing[:3]],
            "saved": False,
            "applied": False
        })
    
    # Sort by match percentage (highest first)
    scored.sort(key=lambda x: x['matchScore']['overall'], reverse=True)
    
    print(f"✅ Found {len(scored)} matches for {len(student_skills)} skills")
    
    return scored[:limit]


@router.get("/skill-gap/{opportunity_id}")
async def analyze_skill_gap(
    opportunity_id: str,
    user_id: str = Query(...),
    db: Session = Depends(get_db)
):
    """Analyze skill gap for a specific opportunity"""
    
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user_id).first()
    opportunity = db.query(Opportunity).filter(Opportunity.id == opportunity_id).first()
    
    if not profile or not opportunity:
        return {"error": "Profile or opportunity not found"}
    
    student_skills = []
    for s in (profile.skills or []):
        if isinstance(s, dict):
            student_skills.append(s.get('name', ''))
        else:
            student_skills.append(str(s))
    
    required_skills = opportunity.skills_required or []
    
    matching = [s for s in required_skills if any(s.lower() in ss.lower() or ss.lower() in s.lower() for ss in student_skills)]
    missing = [s for s in required_skills if not any(s.lower() in ss.lower() or ss.lower() in s.lower() for ss in student_skills)]
    
    match_pct = int((len(matching) / max(len(required_skills), 1)) * 100) if required_skills else 50
    
    return {
        "opportunity_title": opportunity.title,
        "organization": opportunity.organization,
        "currentMatchScore": match_pct,
        "matchingSkills": matching,
        "missingSkills": [
            {
                "skill": skill,
                "importance": "critical" if i < 2 else "recommended",
                "currentLevel": "beginner",
                "requiredLevel": "intermediate"
            }
            for i, skill in enumerate(missing)
        ],
        "recommendedCourses": [
            {
                "title": f"Learn {skill}",
                "platform": "Coursera/Udemy",
                "url": f"https://www.coursera.org/search?query={skill}",
                "duration": "4-6 weeks",
                "difficulty": "Beginner",
                "rating": 4.5,
                "price": "Free"
            }
            for skill in missing[:5]
        ],
        "suggestedProjects": [
            {
                "title": f"Build a project using {skill}",
                "description": f"Create a portfolio project showcasing {skill}",
                "technologies": [skill],
                "difficulty": "Intermediate",
                "estimatedTime": "2-3 weeks",
                "learningOutcomes": [f"Master {skill}"]
            }
            for skill in missing[:3]
        ],
        "roadmap": [
            {
                "step": i+1,
                "title": f"Learn {skill}",
                "description": f"Complete online courses and build projects with {skill}",
                "duration": "2-3 weeks",
                "resources": [
                    f"https://www.youtube.com/results?search_query=learn+{skill}",
                    f"https://www.udemy.com/courses/search/?q={skill}"
                ],
                "milestone": f"Build a project using {skill}"
            }
            for i, skill in enumerate(missing[:5])
        ],
        "estimatedLearningTime": f"{len(missing) * 2}-{len(missing) * 3} weeks"
    }