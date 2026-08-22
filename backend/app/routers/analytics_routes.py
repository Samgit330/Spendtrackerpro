"""Aggregated analytics for dashboard charts."""
import calendar
from datetime import date, timedelta

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import Category, Transaction, User

router = APIRouter(prefix="/analytics", tags=["Analytics"])


def _month_bounds(month: str) -> tuple[date, date]:
    year, m = int(month[:4]), int(month[5:7])
    start = date(year, m, 1)
    last_day = calendar.monthrange(year, m)[1]
    return start, date(year, m, last_day) + timedelta(days=1)


def _base_query(db: Session, user: User):
    return db.query(Transaction).filter(Transaction.user_id == user.id)


@router.get("/summary")
def summary(
    month: str = Query(default_factory=lambda: date.today().strftime("%Y-%m"),
                       pattern=r"^\d{4}-\d{2}$"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    start, end = _month_bounds(month)
    rows = (
        _base_query(db, current_user)
        .with_entities(Transaction.type, func.sum(Transaction.amount))
        .filter(Transaction.tx_date >= start, Transaction.tx_date < end)
        .group_by(Transaction.type)
        .all()
    )
    totals = {t: float(a or 0) for t, a in rows}
    income, expense = totals.get("income", 0.0), totals.get("expense", 0.0)
    count = (
        _base_query(db, current_user)
        .filter(Transaction.tx_date >= start, Transaction.tx_date < end)
        .count()
    )
    return {
        "month": month,
        "income": round(income, 2),
        "expense": round(expense, 2),
        "balance": round(income - expense, 2),
        "savings_rate": round((income - expense) / income * 100, 1) if income else 0.0,
        "transactions_count": count,
    }


@router.get("/category-breakdown")
def category_breakdown(
    month: str = Query(default_factory=lambda: date.today().strftime("%Y-%m"),
                       pattern=r"^\d{4}-\d{2}$"),
    type: str = Query("expense", pattern="^(income|expense)$"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Total amount grouped by category (for the donut chart)."""
    start, end = _month_bounds(month)
    rows = (
        _base_query(db, current_user)
        .join(Category, Transaction.category_id == Category.id)
        .with_entities(
            Category.name.label("name"),
            Category.color.label("color"),
            func.sum(Transaction.amount).label("total"),
        )
        .filter(
            Transaction.type == type,
            Transaction.tx_date >= start,
            Transaction.tx_date < end,
        )
        .group_by(Category.name, Category.color)
        .order_by(func.sum(Transaction.amount).desc())
        .all()
    )
    data = [{"name": r.name, "color": r.color, "value": round(float(r.total), 2)} for r in rows]
    top, rest = data[:8], data[8:]
    if rest:
        top.append({"name": "Others", "color": "#94a3b8",
                    "value": round(sum(x["value"] for x in rest), 2)})
    return {"month": month, "type": type, "items": top}


@router.get("/monthly-trend")
def monthly_trend(
    year: int = Query(default_factory=lambda: date.today().year, ge=2000, le=2100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Income vs expense per month of a year (bar/area chart)."""
    start = date(year, 1, 1)
    end = date(year + 1, 1, 1)
    txs = (
        _base_query(db, current_user)
        .with_entities(Transaction.tx_date, Transaction.type, Transaction.amount)
        .filter(Transaction.tx_date >= start, Transaction.tx_date < end)
        .all()
    )

    buckets = {
        m: {"month": calendar.month_abbr[m], "income": 0.0, "expense": 0.0}
        for m in range(1, 13)
    }
    for tx_date, tx_type, amount in txs:
        buckets[tx_date.month][tx_type] += float(amount)

    trend = [buckets[m] | {"month_num": m} for m in range(1, 13)]
    trend = [
        {"month": b["month"], "month_num": b["month_num"],
         "income": round(b["income"], 2), "expense": round(b["expense"], 2)}
        for b in trend
    ]
    return {"year": year, "items": trend}
