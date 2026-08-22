"""Seed demo data so the dashboard looks alive immediately.

Usage:
    python seed.py            # creates demo@demo.com with ~6 months of data
"""
import random
from datetime import date, timedelta

from app.database import Base, SessionLocal, engine
from app.models import Budget, Category, Transaction, User
from app.routers.auth_routes import DEFAULT_CATEGORIES
from app.security import hash_password

random.seed(42)

DESCRIPTIONS = {
    "Food & Dining": ["Swiggy order", "Zomato lunch", "Cafe coffee", "Dinner out"],
    "Groceries": ["BigBasket groceries", "DMart run", "Vegetables", "Blinkit milk"],
    "Transport": ["Uber ride", "Metro card recharge", "Petrol fill", "Ola cab"],
    "Rent/Home": ["House rent"],
    "Utilities": ["Electricity bill", "WiFi broadband", "Mobile recharge"],
    "Entertainment": ["Netflix", "Movie tickets", "Spotify"],
    "Health": ["Pharmacy", "Gym fee"],
    "Education": ["Udemy course", "Textbooks"],
    "Shopping": ["Amazon order", "Flipkart sale", "Myntra clothes"],
    "Travel": ["IRCTC ticket", "Hotel booking"],
}
PAYMENTS = ["upi", "card", "cash", "netbanking"]


def seed():
    Base.metadata.drop_all(bind=engine)   # fresh demo DB
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    user = User(name="Demo User", email="demo@demo.com",
                password_hash=hash_password("demo123"), currency="INR")
    cats = {name: Category(name=name, type=t, color=c)
            for name, t, c in DEFAULT_CATEGORIES}
    user.categories.extend(cats.values())
    db.add(user)
    db.commit()
    db.refresh(user)

    today = date.today().replace(day=1)
    # 6 months of history
    for back in range(6, -1, -1):
        first_day = date(today.year, today.month, 1) if back == 0 else \
            date(today.year + (today.month - 1 - back) // 12,
                 (today.month - 1 - back) % 12 + 1, 1)

        # salary income
        db.add(Transaction(user_id=user.id, category_id=cats["Salary"].id, type="income",
                           amount=85000, description="Monthly salary",
                           tx_date=first_day + timedelta(days=0), payment_method="netbanking"))

        n_tx = random.randint(14, 22)
        for _ in range(n_tx):
            cat_name = random.choice(list(DESCRIPTIONS.keys()))
            day = random.randint(0, 27)
            tx_date = first_day + timedelta(days=day)
            if tx_date > date.today():
                continue
            base = {"Food & Dining": 450, "Groceries": 1200, "Transport": 200,
                    "Rent/Home": 18000, "Utilities": 1500, "Entertainment": 600,
                    "Health": 800, "Education": 1500, "Shopping": 2500,
                    "Travel": 3000}[cat_name]
            amount = round(random.uniform(0.6, 1.6) * base, 2)
            desc = random.choice(DESCRIPTIONS[cat_name])
            db.add(Transaction(user_id=user.id, category_id=cats[cat_name].id,
                               type="expense", amount=amount, description=desc,
                               tx_date=tx_date, payment_method=random.choice(PAYMENTS)))

        # budgets for this month only on recent months
        if back <= 1:
            m = f"{first_day.year}-{first_day.month:02d}"
            for cname, limit in [("Food & Dining", 6000), ("Transport", 2000),
                                 ("Shopping", 4000), ("Groceries", 5000)]:
                db.add(Budget(user_id=user.id, category_id=cats[cname].id,
                              month=m, limit_amount=limit))

    db.commit()
    total = db.query(Transaction).filter_by(user_id=user.id).count()
    print(f"Seeded demo@demo.com / demo123 -> {total} transactions. Done!")


if __name__ == "__main__":
    seed()
