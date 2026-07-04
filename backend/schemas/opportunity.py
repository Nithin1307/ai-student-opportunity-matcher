from pydantic import BaseModel
from typing import List, Optional, Dict
from datetime import datetime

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

class ProjectSchema(BaseModel):
    title: str
    description: str
    technologies: List[str]
    url: Optional[str] = None
    githubUrl: Optional[str] = None
    startDate: str
    endDate: Optional[str] = None

class MatchScoreSchema(BaseModel):
    overall: float
    skills: float
    projects: float
    interests: float
    education: float
    experience: float

class OpportunityResponse(BaseModel):
    id: str
    title: str
    organization: str
    organizationLogo: Optional[str] = None
    category: str
    description: str
    skillsRequired: List[str]
    eligibility: str
    deadline: str
    duration: str
    stipend: Optional[str] = None
    location: str
    remote: bool
    tags: List[str]
    applyUrl: str
    difficulty: str
    status: str
    
    class Config:
        from_attributes = True

class RecommendationResponse(BaseModel):
    id: str
    opportunity: OpportunityResponse
    matchScore: MatchScoreSchema
    aiExplanation: str
    matchingSkills: List[str]
    relevantProjects: List[ProjectSchema]
    missingSkills: List[str]
    preparationSuggestions: List[str]
    saved: bool
    applied: bool

class SearchParams(BaseModel):
    query: Optional[str] = None
    categories: Optional[List[str]] = None
    remote: Optional[bool] = None
    location: Optional[str] = None
    skills: Optional[List[str]] = None
    matchScoreMin: Optional[float] = None
    sortBy: Optional[str] = "latest"