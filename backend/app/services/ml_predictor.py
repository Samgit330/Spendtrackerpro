"""
ML service: next-month expense prediction.

Model: Simple Linear Regression (Ordinary Least Squares) from scikit-learn.
  x = month index (0,1,2,...)   y = total spent that month
We fit one model for the overall monthly expense and one per category,
then extrapolate to the next month. R^2 tells us how confident the fit is.
"""
from __future__ import annotations

import calendar
from datetime import date

import numpy as np
from sqlalchemy.orm import Session

from app.models import Category, Transaction

MONTHS_BACK = 12          # training window
MIN_MONTHS_REQUIRED = 3   # below this -> fallback to average


def _shift_months(d: date, k: int) -> date:
    """Return first day of month shifted by k months."""
    total = d.year * 12 + (d.month - 1) + k
    return date(total // 12, total % 12 + 1, 1)


def _month_series() -> list[str]:
    """Last N months as 'YYYY-MM' strings, oldest first."""
    first = _shift_months(date.today().replace(day=1), -(MONTHS_BACK - 1))
    return [f"{_shift_months(first, i).year}-{_shift_months(first, i).month:02d}"
            for i in range(MONTHS_BACK)]


def _fetch_monthly_totals(db: Session, user_id: int) -> tuple[list[str], dict[int | None, list[float]]]:
    """
    Returns:
      labels: ['2025-09', '2025-10', ...]
      totals: {category_id(or None): [amount_per_month]}  (expenses only)
    """
    labels = _month_series()
    label_index = {label: i for i, label in enumerate(labels)}

    start_parts = labels[0].split("-")
    start = date(int(start_parts[0]), int(start_parts[1]), 1)
    end = _shift_months(date.today().replace(day=1), 1)

    rows = (
        db.query(Transaction.category_id, Transaction.tx_date, Transaction.amount)
        .filter(
            Transaction.user_id == user_id,
            Transaction.type == "expense",
            Transaction.tx_date >= start,
            Transaction.tx_date < end,
        )
        .all()
    )

    series: dict[int | None, list[float]] = {}
    totals: dict[int | None, list[float]] = {}

    def bucket(cat_id):
        return totals.setdefault(cat_id, [0.0] * len(labels))

    for cat_id, tx_date, amount in rows:
        label = f"{tx_date.year}-{tx_date.month:02d}"
        idx = label_index.get(label)
        if idx is not None:
            bucket(cat_id)[idx] += float(amount)

    del series
    return labels, totals


def _regress(y: list[float]) -> tuple[float, float]:
    """Fit y = m*x + c; returns (next_month_prediction, r2_score)."""
    x = np.arange(len(y), dtype=float)
    X = x.reshape(-1, 1)

    try:
        from sklearn.linear_model import LinearRegression
        from sklearn.metrics import r2_score
        model = LinearRegression()
        model.fit(X, y)
        pred = float(model.predict(np.array([[len(y)]]))[0])
        score = float(r2_score(y, model.predict(X))) if len(set(y)) > 1 else None
    except ImportError:
        # Pure-numpy fallback (least squares closed form)
        m, c = np.polyfit(x, np.array(y, dtype=float), 1)
        y_hat = m * x + c
        ss_res = float(np.sum((np.array(y) - y_hat) ** 2))
        ss_tot = float(np.sum((np.array(y) - np.mean(y)) ** 2))
        pred = float(m * len(y) + c)
        score = 1 - ss_res / ss_tot if ss_tot else None

    return max(pred, 0.0), score if score is not None else 0.0


def predict_next_month(db: Session, user_id: int) -> dict:
    """Full prediction payload consumed by the frontend."""
    labels, totals = _fetch_monthly_totals(db, user_id)

    # Overall monthly spend = sum of every category's series element-wise.
    overall_series = [0.0] * len(labels)
    for series in totals.values():
        for i, v in enumerate(series):
            overall_series[i] += v

    history = [
        {"month": f"{calendar.month_abbr[int(l[5:])]} {l[:4]}", "total": round(v, 2)}
        for l, v in zip(labels, overall_series)
    ]

    months_with_data = sum(1 for v in overall_series if v > 0)
    if months_with_data < MIN_MONTHS_REQUIRED:
        avg = round(sum(overall_series) / len(overall_series), 2)
        return {
            "model": "insufficient-data",
            "message": f"Only {months_with_data} month(s) of data. Add expenses for at "
                       f"{MIN_MONTHS_REQUIRED} months to unlock regression-based forecasting. "
                       "Showing simple average for now.",
            "next_month": _shift_months(date.today(), 1).strftime("%B %Y"),
            "predicted_total": avg,
            "confidence": {"r2": None, "label": "low"},
            "history": history,
            "categories": [],
        }

    predicted_total, r2_overall = _regress(overall_series)

    categories_out: list[dict] = []
    cat_ids = sorted(totals.keys())
    if cat_ids:
        cats = db.query(Category).filter(Category.id.in_(cat_ids)).all()
        name_color = {c.id: (c.name, c.color) for c in cats}
        for cid in cat_ids:
            series = totals[cid]
            if all(v == 0 for v in series):
                continue
            pred_cat, _ = _regress(series)
            name, color = name_color.get(cid, ("Unknown", "#94a3b8"))
            categories_out.append(
                {"name": name, "color": color, "predicted": round(pred_cat, 2),
                 "last_month": round(series[-1], 2)}
            )
    categories_out.sort(key=lambda c: c["predicted"], reverse=True)
    categories_out = categories_out[:6]

    label = "good" if r2_overall >= 0.7 else ("moderate" if r2_overall >= 0.4 else "low")
    return {
        "model": "linear-regression",
        "message": "Prediction based on Linear Regression over your last "
                   f"{months_with_data} active months.",
        "next_month": _shift_months(date.today(), 1).strftime("%B %Y"),
        "predicted_total": round(predicted_total, 2),
        "confidence": {"r2": round(r2_overall, 3), "label": label},
        "history": history,
        "categories": categories_out,
    }
