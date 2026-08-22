"""Pydantic schemas - request validation & response shaping."""
from datetime import date, datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

TxType = Literal["income", "expense"]


# ---------------- Auth / Users ----------------
class UserCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=6)
    currency: str = "INR"


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    currency: str
    created_at: Optional[datetime] = None


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class ProfileUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    currency: Optional[str] = None


class PasswordChange(BaseModel):
    current_password: str
    new_password: str = Field(min_length=6)


# ---------------- Categories ----------------
class CategoryCreate(BaseModel):
    name: str = Field(min_length=1, max_length=50)
    type: TxType
    color: str = "#6366f1"
    icon: str = "wallet"


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=50)
    color: Optional[str] = None
    icon: Optional[str] = None


class CategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    type: str
    color: str
    icon: str


# ---------------- Transactions ----------------
class TransactionCreate(BaseModel):
    type: TxType
    amount: float = Field(gt=0)
    category_id: Optional[int] = None          # None -> auto-categorize
    description: str = Field(default="", max_length=255)
    tx_date: Optional[date] = None             # None -> today
    payment_method: Literal["cash", "upi", "card", "netbanking", "other"] = "other"


class TransactionUpdate(BaseModel):
    type: Optional[TxType] = None
    amount: Optional[float] = Field(default=None, gt=0)
    category_id: Optional[int] = None
    description: Optional[str] = Field(default=None, max_length=255)
    tx_date: Optional[date] = None
    payment_method: Optional[Literal["cash", "upi", "card", "netbanking", "other"]] = None


class TransactionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    type: str
    amount: float
    description: str
    tx_date: date
    payment_method: str
    category: Optional[CategoryOut] = None


class PagedTransactions(BaseModel):
    items: list[TransactionOut]
    total: int
    page: int
    page_size: int


# ---------------- Budgets ----------------
class BudgetUpsert(BaseModel):
    category_id: int
    month: str = Field(pattern=r"^\d{4}-\d{2}$")
    limit_amount: float = Field(gt=0)


class BudgetStatus(BaseModel):
    id: int
    month: str
    limit_amount: float
    spent: float
    remaining: float
    percent_used: float
    status: Literal["ok", "warning", "exceeded"]
    category: CategoryOut


class AlertItem(BaseModel):
    category_name: str
    color: str
    spent: float
    limit_amount: float
    percent_used: float
    status: Literal["warning", "exceeded"]
