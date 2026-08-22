"""ML prediction endpoint."""
from fastapi import APIRouter, Depends
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import User
from app.services.ml_predictor import predict_next_month

router = APIRouter(prefix="/predictions", tags=["Predictions"])


@router.get("/next-month")
def next_month_prediction(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """🤖 Forecast next month's spending per category (Linear Regression)."""
    try:
        return predict_next_month(db, current_user.id)
    except SQLAlchemyError:
        return {"model": "unavailable", "message": "Could not compute prediction.",
                "predicted_total": None, "history": [], "categories": []}
