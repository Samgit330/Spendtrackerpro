"""Reports: CSV export of transactions."""
import csv
import io
from datetime import date

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import Transaction, User

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/export.csv")
def export_csv(
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Transaction).filter(Transaction.user_id == current_user.id)
    if start_date:
        query = query.filter(Transaction.tx_date >= start_date)
    if end_date:
        query = query.filter(Transaction.tx_date <= end_date)
    rows = query.order_by(Transaction.tx_date.desc()).all()

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(["Date", "Type", "Category", "Description", "Amount", "Payment Method"])
    for t in rows:
        writer.writerow([
            t.tx_date.isoformat(),
            t.type,
            t.category.name if t.category else "Uncategorized",
            t.description,
            f"{float(t.amount):.2f}",
            t.payment_method,
        ])
    buffer.seek(0)

    filename = f"transactions_{date.today().isoformat()}.csv"
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
