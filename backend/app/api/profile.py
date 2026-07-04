from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Query
from sqlalchemy.orm import Session
from database import get_db
from app.models.user import StudentProfile, User
from app.services.gemini_service import gemini_service
import PyPDF2
import io
import json

router = APIRouter()

@router.get("/{user_id}")
async def get_profile(user_id: str, db: Session = Depends(get_db)):
    """Get user profile"""
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user_id).first()
    
    if not profile:
        return {
            "userId": user_id,
            "skills": [],
            "interests": [],
            "education": [],
            "certifications": [],
            "projects": [],
            "languages": [],
            "experience": [],
            "preferredCareerDomain": [],
            "preferredLocation": [],
            "graduationYear": None,
            "aiSummary": None
        }
    
    return {
        "userId": profile.user_id,
        "skills": profile.skills or [],
        "interests": profile.interests or [],
        "education": profile.education or [],
        "certifications": profile.certifications or [],
        "projects": profile.projects or [],
        "languages": profile.languages or [],
        "experience": profile.experience or [],
        "preferredCareerDomain": profile.preferred_career_domain or [],
        "preferredLocation": profile.preferred_location or [],
        "graduationYear": profile.graduation_year,
        "aiSummary": profile.ai_summary
    }

@router.post("/upload-resume")
async def upload_resume(
    user_id: str = Query(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """Upload and parse resume with Gemini AI"""
    
    if not file.filename.endswith('.pdf'):
        raise HTTPException(status_code=400, detail="Only PDF files allowed")
    
    try:
        content = await file.read()
        
        if len(content) == 0:
            raise HTTPException(status_code=400, detail="Empty file")
        
        # Extract text from PDF
        pdf_file = io.BytesIO(content)
        pdf_reader = PyPDF2.PdfReader(pdf_file)
        
        resume_text = ""
        for page in pdf_reader.pages:
            text = page.extract_text()
            if text:
                resume_text += text + "\n"
        
        if not resume_text.strip():
            raise HTTPException(status_code=400, detail="Cannot extract text from PDF")
        
        print(f"📝 Extracted {len(resume_text)} chars from resume")
        
        # Extract data using Gemini/basic extraction
        extracted_data = await gemini_service.extract_resume_data(resume_text)
        
        skills_count = len(extracted_data.get('skills', []))
        projects_count = len(extracted_data.get('projects', []))
        education_count = len(extracted_data.get('education', []))
        
        print(f"✅ Extracted: {skills_count} skills, {projects_count} projects, {education_count} education")
        
        # Save to database
        profile = db.query(StudentProfile).filter(StudentProfile.user_id == user_id).first()
        
        if not profile:
            profile = StudentProfile(user_id=user_id)
            db.add(profile)
        
        profile.skills = extracted_data.get('skills', [])
        profile.education = extracted_data.get('education', [])
        profile.projects = extracted_data.get('projects', [])
        profile.certifications = extracted_data.get('certifications', [])
        profile.experience = extracted_data.get('experience', [])
        profile.interests = extracted_data.get('interests', [])
        profile.languages = extracted_data.get('languages', [])
        profile.ai_summary = extracted_data.get('summary', '')
        profile.resume_text = resume_text
        
        db.commit()
        
        return {
            "message": "Resume analyzed successfully",
            "profile": {
                "skills": profile.skills,
                "education": profile.education,
                "projects": profile.projects,
                "certifications": profile.certifications,
                "experience": profile.experience,
                "interests": profile.interests,
                "languages": profile.languages,
                "aiSummary": profile.ai_summary
            },
            "stats": {
                "skillsCount": skills_count,
                "projectsCount": projects_count,
                "educationCount": education_count
            }
        }
    
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Upload error: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")