from fastapi import APIRouter, HTTPException, Depends
from sqlalchemy.orm import Session
from database import get_db
from pydantic import BaseModel

router = APIRouter()

class LoginRequest(BaseModel):
    email: str
    password: str

class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str

@router.post("/login")
async def login(request: LoginRequest):
    return {"message": "Login successful", "user_id": "123"}

@router.post("/register")
async def register(request: RegisterRequest):
    return {"message": "Registration successful", "user_id": "123"}

@router.get("/me")
async def get_current_user():
    return {"id": "123", "name": "Test User", "email": "test@example.com"}