from pydantic import BaseModel
from typing import List, Optional

class SkillSchema(BaseModel):
    name: str
    level: str
    category: str

class EducationSchema(BaseModel):
    institution: str
    degree: str
    field: str
    startYear: int
    endYear: Optional[int] = None
    gpa: Optional[float] = None

class CertificationSchema(BaseModel):
    name: str
    issuer: str
    date: str
    url: Optional[str] = None

class ProjectSchema(BaseModel):
    title: str
    description: str
    technologies: List[str]
    url: Optional[str] = None
    githubUrl: Optional[str] = None
    startDate: str
    endDate: Optional[str] = None

class LanguageSchema(BaseModel):
    name: str
    proficiency: str

class ProfileResponse(BaseModel):
    id: str
    userId: str
    skills: List[SkillSchema]
    interests: List[str]
    education: List[EducationSchema]
    certifications: List[CertificationSchema]
    projects: List[ProjectSchema]
    languages: List[LanguageSchema]
    preferredCareerDomain: List[str]
    preferredLocation: List[str]
    graduationYear: Optional[int] = None
    resumeUrl: Optional[str] = None
    aiSummary: Optional[str] = None
    
    class Config:
        from_attributes = True

class ProfileUpdate(BaseModel):
    skills: Optional[List[SkillSchema]] = None
    interests: Optional[List[str]] = None
    education: Optional[List[EducationSchema]] = None
    certifications: Optional[List[CertificationSchema]] = None
    projects: Optional[List[ProjectSchema]] = None
    languages: Optional[List[LanguageSchema]] = None
    preferredCareerDomain: Optional[List[str]] = None
    preferredLocation: Optional[List[str]] = None
    graduationYear: Optional[int] = None