from fastapi import APIRouter, Query, Depends
from sqlalchemy.orm import Session
from database import get_db
from app.models.user import StudentProfile, Opportunity
import random

router = APIRouter()

@router.get("/")
async def get_recommendations(
    user_id: str = Query(...),
    limit: int = Query(20),
    db: Session = Depends(get_db)
):
    """Get PERSONALIZED recommendations based on student's extracted skills"""
    
    # Get student profile with their extracted skills
    profile = db.query(StudentProfile).filter(
        StudentProfile.user_id == user_id
    ).first()
    
    if not profile or not profile.skills or len(profile.skills) == 0:
        print(f"❌ No skills found for user: {user_id}")
        return []
    
    # Extract student's skill names
    student_skills = []
    for s in profile.skills:
        if isinstance(s, dict):
            name = s.get('name', '').lower().strip()
        else:
            name = str(s).lower().strip()
        if name:
            student_skills.append(name)
    
    print(f"\n🎯 Student {user_id} skills: {student_skills}")
    
    # Get all active internships and hackathons from database
    all_opportunities = db.query(Opportunity).filter(
        Opportunity.status.in_(['active', 'new', 'closing-soon']),
        Opportunity.category.in_(['internship', 'hackathon'])
    ).all()
    
    # If no opportunities or very few, fetch from LinkedIn for this student's skills
    if len(all_opportunities) < 5:
        print(f"📡 Fetching LinkedIn jobs for skills: {student_skills}")
        from app.services.live_jobs_service import live_jobs_service
        
        try:
            jobs = await live_jobs_service.search_linkedin_for_skills(student_skills, limit=30)
            
            # Save new jobs to database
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
            print(f"✅ Saved {saved} new LinkedIn jobs for student {user_id}")
            
            # Reload opportunities
            all_opportunities = db.query(Opportunity).filter(
                Opportunity.status.in_(['active', 'new', 'closing-soon']),
                Opportunity.category.in_(['internship', 'hackathon'])
            ).all()
            
        except Exception as e:
            print(f"❌ LinkedIn fetch error: {e}")
    
    if not all_opportunities:
        print("❌ No opportunities available")
        return []
    
    print(f"📊 Matching against {len(all_opportunities)} opportunities")
    
    # Score each opportunity based on THIS student's skills
    scored_results = []
    
    for opp in all_opportunities:
        opp_skills = opp.skills_required if opp.skills_required else []
        
        if not opp_skills:
            # No skills listed - give random mid score
            match_pct = random.randint(30, 55)
            matching = []
            missing = []
        else:
            # Compare student skills with required skills
            matching = []
            missing = []
            
            for req_skill in opp_skills:
                req_lower = req_skill.lower().strip()
                
                # Check if student has this skill (exact or partial match)
                matched = False
                for student_skill in student_skills:
                    if req_lower in student_skill or student_skill in req_lower:
                        matching.append(req_skill)
                        matched = True
                        break
                
                if not matched:
                    missing.append(req_skill)
            
            # Calculate match percentage
            if len(opp_skills) > 0:
                match_pct = int((len(matching) / len(opp_skills)) * 100)
            else:
                match_pct = 50
        
        # Boost hackathons slightly
        if opp.category == 'hackathon':
            match_pct = min(match_pct + 10, 98)
        
        # Generate personalized explanation
        if len(matching) >= 3:
            explanation = f"🎯 Strong match! Your {', '.join(matching[:3])} skills align perfectly with this {opp.category}."
        elif len(matching) >= 1:
            explanation = f"👍 Good fit! Your {matching[0]} skill matches this {opp.category}."
        elif len(missing) > 0:
            explanation = f"📚 Learning opportunity! Build skills in {', '.join(missing[:2])} to qualify."
        else:
            explanation = f"💡 Apply to this {opp.category} to grow your skills!"
        
        scored_results.append({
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
                "projects": random.randint(40, 85),
                "interests": random.randint(40, 85),
                "education": 70,
                "experience": random.randint(40, 80)
            },
            "aiExplanation": explanation,
            "matchingSkills": matching,
            "relevantProjects": [],
            "missingSkills": missing,
            "preparationSuggestions": [
                f"Practice {skill} with hands-on projects" for skill in missing[:3]
            ],
            "saved": False,
            "applied": False
        })
    
    # Sort by match percentage (highest first)
    scored_results.sort(key=lambda x: x['matchScore']['overall'], reverse=True)
    
    # Print top matches for debugging
    print(f"\n✅ Top {min(5, len(scored_results))} matches for this student:")
    for r in scored_results[:5]:
        print(f"  {r['matchScore']['overall']}% - {r['opportunity']['title'][:70]}")
        print(f"    ✅ Matching: {r['matchingSkills'][:3] if r['matchingSkills'] else 'None'}")
        print(f"    ❌ Missing: {r['missingSkills'][:3] if r['missingSkills'] else 'None'}")
    
    return scored_results[:limit]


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
    
    # Get student skills
    student_skills = []
    for s in (profile.skills or []):
        if isinstance(s, dict):
            student_skills.append(s.get('name', '').lower())
        else:
            student_skills.append(str(s).lower())
    
    required_skills = opportunity.skills_required or []
    
    matching = []
    missing = []
    
    for skill in required_skills:
        skill_lower = skill.lower()
        if any(skill_lower in s or s in skill_lower for s in student_skills):
            matching.append(skill)
        else:
            missing.append(skill)
    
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
                "step": i + 1,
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