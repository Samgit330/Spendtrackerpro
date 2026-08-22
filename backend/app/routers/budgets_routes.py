"""Budget CRUD + overspending alerts."""
import calendar
from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import Budget, Category, User
from app.schemas import AlertItem, BudgetStatus, BudgetUpsert

router = APIRouter(prefix="/budgets", tags=["Budgets"])


def _month_bounds(month: str) -> tuple[date, date]:
    year, m = int(month[:4]), int(month[5:7])
    start = date(year, m, 1)
    last_day = calendar.monthrange(year, m)[1]
    return start, date(year, m, last_day) + timedelta(days=1)


def _spent_by_category(db: Session, user_id: int, month: str) -> dict[int, float]:
    """Sum of expense amounts per category_id within the given 'YYYY-MM'."""
    from app.models import Transaction

    start, end = _month_bounds(month)
    results = (
        db.query(Transaction.category_id, Transaction.amount)
        .filter(
            Transaction.user_id == user_id,
            Transaction.type == "expense",
            Transaction.tx_date >= start,
            Transaction.tx_date < end,
        )
        .all()
    )
    totals: dict[int, float] = {}
    for cat_id, amount in results:
        if cat_id is not None:
            totals[cat_id] = round(totals.get(cat_id, 0) + float(amount), 2)
    return totals


def _to_status(budget: Budget, spent: float) -> BudgetStatus:
    limit = float(budget.limit_amount)
    percent = round(spent / limit * 100, 1) if limit else 0.0
    status = "exceeded" if percent > 100 else ("warning" if percent >= 80 else "ok")
    return BudgetStatus(
        id=budget.id,
        month=budget.month,
        limit_amount=limit,
        spent=round(spent, 2),
        remaining=round(limit - spent, 2),
        percent_used=percent,
        status=status,
        category=budget.category,
    )


@router.get("", response_model=list[BudgetStatus])
def list_budgets(
    month: str = Query(default_factory=lambda: date.today().strftime("%Y-%m"),
                       pattern=r"^\d{4}-\d{2}$"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    budgets = (
        db.query(Budget)
        .filter(Budget.user_id == current_user.id, Budget.month == month)
        .all()
    )
    spent_map = _spent_by_category(db, current_user.id, month)
    result = [_to_status(b, spent_map.get(b.category_id, 0.0)) for b in budgets]
    result.sort(key=lambda r: r.percent_used, reverse=True)
    return result


@router.post("", response_model=BudgetStatus, status_code=status.HTTP_201_CREATED)
def upsert_budget(
    payload: BudgetUpsert,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    category = (
        db.query(Category)
        .filter(
            Category.id == payload.category_id,
            Category.user_id == current_user.id,
            Category.type == "expense",
        )
        .first()
    )
    if not category:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Pick a valid expense category")

    budget = (
        db.query(Budget)
        .filter(
            Budget.user_id == current_user.id,
            Budget.category_id == payload.category_id,
            Budget.month == payload.month,
        )
        .first()
    )
    if budget:
        budget.limit_amount = payload.limit_amount  # update existing limit
    else:
        budget = Budget(user_id=current_user.id, **payload.model_dump())
        db.add(budget)
    db.commit()
    db.refresh(budget)

    spent_map = _spent_by_category(db, current_user.id, budget.month)
    return _to_status(budget, spent_map.get(budget.category_id, 0.0))


@router.delete("/{budget_id}", status_code=status.HTTP_200_OK)
def delete_budget(
    budget_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    budget = (
        db.query(Budget)
        .filter(Budget.id == budget_id, Budget.user_id == current_user.id)
        .first()
    )
    if not budget:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Budget not found")
    db.delete(budget)
    db.commit()
    return {"message": "Budget removed"}


@router.get("/alerts", response_model=list[AlertItem])
def alerts(
    month: str = Query(default_factory=lambda: date.today().strftime("%Y-%m"),
                       pattern=r"^\d{4}-\d{2}$"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    statuses = list_budgets(month=month, current_user=current_user, db=db)
    return [
        AlertItem(
            category_name=s.category.name,
            color=s.category.color,
            spent=s.spent,
            limit_amount=s.limit_amount,
            percent_used=s.percent_used,
            status=s.status,
        )
        for s in statuses
        if s.status in ("warning", "exceeded")
    ]
