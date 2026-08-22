"""Auth routes: register, login, me."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.deps import get_current_user
from app.models import Category, User
from app.schemas import TokenResponse, UserCreate, UserLogin, UserOut
from app.security import create_access_token, hash_password, verify_password
from app.database import get_db

router = APIRouter(prefix="/auth", tags=["Auth"])

DEFAULT_CATEGORIES: list[tuple[str, str, str]] = [
    # (name, type, color)
    ("Food & Dining", "expense", "#f97316"),
    ("Groceries", "expense", "#84cc16"),
    ("Transport", "expense", "#3b82f6"),
    ("Rent/Home", "expense", "#8b5cf6"),
    ("Utilities", "expense", "#eab308"),
    ("Entertainment", "expense", "#ec4899"),
    ("Health", "expense", "#ef4444"),
    ("Education", "expense", "#06b6d4"),
    ("Shopping", "expense", "#d946ef"),
    ("Travel", "expense", "#14b8a6"),
    ("Others", "expense", "#64748b"),
    ("Salary", "income", "#22c55e"),
    ("Freelance", "income", "#0ea5e9"),
    ("Investments", "income", "#a855f7"),
    ("Other Income", "income", "#10b981"),
]


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == payload.email.lower()).first():
        raise HTTPException(status.HTTP_409_CONFLICT, "Email already registered")

    user = User(
        name=payload.name.strip(),
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        currency=payload.currency,
    )
    for name, ctype, color in DEFAULT_CATEGORIES:
        user.categories.append(Category(name=name, type=ctype, color=color))
    db.add(user)
    db.commit()
    db.refresh(user)

    return TokenResponse(access_token=create_access_token(user.id), user=UserOut.model_validate(user))


@router.post("/login", response_model=TokenResponse)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email.lower()).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid email or password")

    return TokenResponse(access_token=create_access_token(user.id), user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)):
    return current_user
