from sqlalchemy import Column, String, Integer, Boolean, DateTime, JSON, Float, ForeignKey
from sqlalchemy.sql import func
from database import Base
import uuid

def generate_uuid():
    return str(uuid.uuid4())

class User(Base):
    __tablename__ = "users"
    
    id = Column(String, primary_key=True, default=generate_uuid)
    email = Column(String, unique=True, index=True, nullable=False)
    name = Column(String, nullable=False)
    avatar = Column(String)
    profile_strength = Column(Integer, default=0)
    ai_match_score = Column(Integer, default=0)
    preferences = Column(JSON, default={})
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

class StudentProfile(Base):
    __tablename__ = "student_profiles"
    
    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String, unique=True)
    skills = Column(JSON, default=[])
    interests = Column(JSON, default=[])
    education = Column(JSON, default=[])
    certifications = Column(JSON, default=[])
    projects = Column(JSON, default=[])
    languages = Column(JSON, default=[])
    experience = Column(JSON, default=[])
    preferred_career_domain = Column(JSON, default=[])
    preferred_location = Column(JSON, default=[])
    graduation_year = Column(Integer)
    resume_url = Column(String)
    resume_text = Column(String)
    ai_summary = Column(String)
    embedding = Column(JSON)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

class Opportunity(Base):
    __tablename__ = "opportunities"
    
    id = Column(String, primary_key=True, default=generate_uuid)
    title = Column(String, nullable=False)
    organization = Column(String, nullable=False)
    organization_logo = Column(String)
    category = Column(String, nullable=False)
    description = Column(String)
    skills_required = Column(JSON, default=[])
    eligibility = Column(String)
    deadline = Column(String)
    duration = Column(String)
    stipend = Column(String)
    location = Column(String)
    remote = Column(Boolean, default=False)
    tags = Column(JSON, default=[])
    apply_url = Column(String)
    difficulty = Column(String)
    status = Column(String, default="active")
    source = Column(String, default="manual")
    source_id = Column(String)
    views = Column(Integer, default=0)
    applications = Column(Integer, default=0)
    embedding = Column(JSON)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

class SavedOpportunity(Base):
    __tablename__ = "saved_opportunities"
    
    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String)
    opportunity_id = Column(String)
    saved_at = Column(DateTime(timezone=True), server_default=func.now())

class Notification(Base):
    __tablename__ = "notifications"
    
    id = Column(String, primary_key=True, default=generate_uuid)
    user_id = Column(String)
    type = Column(String)
    title = Column(String)
    message = Column(String)
    read = Column(Boolean, default=False)
    link = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())