"""Transaction CRUD + search/filter/pagination."""
import calendar
from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import Category, Transaction, User
from app.schemas import PagedTransactions, TransactionCreate, TransactionOut, TransactionUpdate
from app.services.categorizer import auto_categorize

router = APIRouter(prefix="/transactions", tags=["Transactions"])


def month_range(month: str) -> tuple[date, date]:
    """'2026-08' -> (first day, first day of next month)."""
    year, m = int(month[:4]), int(month[5:7])
    start = date(year, m, 1)
    last_day = calendar.monthrange(year, m)[1]
    end = date(year, m, last_day) + timedelta(days=1)
    return start, end


def _owned_tx(db: Session, user: User, tx_id: int) -> Transaction:
    tx = (
        db.query(Transaction)
        .filter(Transaction.id == tx_id, Transaction.user_id == user.id)
        .first()
    )
    if not tx:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Transaction not found")
    return tx


def _validate_category(db: Session, user: User, category_id: int | None) -> Category | None:
    if category_id is None:
        return None
    category = (
        db.query(Category)
        .filter(Category.id == category_id, Category.user_id == user.id)
        .first()
    )
    if not category:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid category")
    return category


@router.get("", response_model=PagedTransactions)
def list_transactions(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100),
    type: str | None = Query(None, pattern="^(income|expense)$"),
    category_id: int | None = None,
    q: str | None = Query(None, max_length=100),
    month: str | None = Query(None, pattern=r"^\d{4}-\d{2}$"),
    start_date: date | None = None,
    end_date: date | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Transaction).filter(Transaction.user_id == current_user.id)

    if type:
        query = query.filter(Transaction.type == type)
    if category_id:
        query = query.filter(Transaction.category_id == category_id)
    if q:
        like = f"%{q.lower()}%"
        query = query.filter(Transaction.description.ilike(like))
    if month:
        start, end = month_range(month)
        query = query.filter(Transaction.tx_date >= start, Transaction.tx_date < end)
    else:
        if start_date:
            query = query.filter(Transaction.tx_date >= start_date)
        if end_date:
            query = query.filter(Transaction.tx_date <= end_date)

    total = query.count()
    items = (
        query.order_by(Transaction.tx_date.desc(), Transaction.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return PagedTransactions(items=items, total=total, page=page, page_size=page_size)


@router.post("", response_model=TransactionOut, status_code=status.HTTP_201_CREATED)
def create_transaction(
    payload: TransactionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    category = _validate_category(db, current_user, payload.category_id)

    if category is None and payload.type == "expense":
        # 🤖 Smart auto-categorization from description keywords
        categories = db.query(Category).filter(Category.user_id == current_user.id).all()
        category = auto_categorize(payload.description, categories)

    tx = Transaction(
        user_id=current_user.id,
        category_id=category.id if category else None,
        type=payload.type,
        amount=payload.amount,
        description=payload.description.strip(),
        tx_date=payload.tx_date or date.today(),
        payment_method=payload.payment_method,
    )
    db.add(tx)
    db.commit()
    db.refresh(tx)
    return tx


@router.get("/{tx_id}", response_model=TransactionOut)
def get_transaction(
    tx_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return _owned_tx(db, current_user, tx_id)


@router.put("/{tx_id}", response_model=TransactionOut)
def update_transaction(
    tx_id: int,
    payload: TransactionUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    tx = _owned_tx(db, current_user, tx_id)
    data = payload.model_dump(exclude_unset=True)

    if "category_id" in data:
        data["category_id"] = (_validate_category(db, current_user, data["category_id"]).id
                               if data["category_id"] is not None else None)
    for field, value in data.items():
        setattr(tx, field, value)
    db.commit()
    db.refresh(tx)
    return tx


@router.delete("/{tx_id}", status_code=status.HTTP_200_OK)
def delete_transaction(
    tx_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    tx = _owned_tx(db, current_user, tx_id)
    db.delete(tx)
    db.commit()
    return {"message": "Transaction deleted"}
