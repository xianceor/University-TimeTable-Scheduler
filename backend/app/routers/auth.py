from fastapi import APIRouter, HTTPException, Depends, status
from pydantic import BaseModel

router = APIRouter(prefix="/api/auth", tags=["Auth"])

class LoginRequest(BaseModel):
    username: str
    password: str

class LoginResponse(BaseModel):
    access_token: str
    token_type: str
    user: dict

@router.post("/login", response_model=LoginResponse)
def login(req: LoginRequest):
    # Local admin authentication
    if req.username == "admin" and req.password == "admin123":
        return {
            "access_token": "admin-local-jwt-token-sharda-2026",
            "token_type": "bearer",
            "user": {
                "id": 1,
                "name": "System Administrator",
                "role": "Admin",
                "email": "admin@sharda.ac.in",
                "department": "Dean Academic Affairs"
            }
        }
    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid credentials. Hint: admin / admin123"
    )
