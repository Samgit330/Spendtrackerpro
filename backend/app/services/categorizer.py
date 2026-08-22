"""
Keyword-based auto-categorization.

When a user adds a transaction without picking a category we scan the
description for keywords and suggest the best matching expense category.
This runs fully offline - a simple, explainable NLP heuristic that is easy
to defend in a viva ("bag-of-keywords matching").
"""
from app.models import Category

KEYWORDS: dict[str, list[str]] = {
    "Food & Dining": ["restaurant", "cafe", "coffee", "pizza", "burger", "swiggy",
                      "zomato", "lunch", "dinner", "breakfast", "food", "tea"],
    "Groceries": ["grocery", "supermarket", "vegetables", "bigbasket", "blinkit",
                  "dmart", "milk", "fruits"],
    "Transport": ["uber", "ola", "metro", "bus", "train", "petrol", "fuel",
                  "taxi", "auto fare", "parking"],
    "Rent/Home": ["rent", "maintenance", "society"],
    "Utilities": ["electricity", "water bill", "gas", "wifi", "internet",
                  "mobile recharge", "jio", "airtel", "broadband"],
    "Entertainment": ["netflix", "movie", "spotify", "game", "cinema",
                      "prime video", "youtube premium"],
    "Health": ["pharmacy", "doctor", "hospital", "medicine", "gym",
               "clinic", "apollo"],
    "Education": ["course", "tuition", "book", "exam fee", "udemy", "coursera"],
    "Shopping": ["amazon", "flipkart", "myntra", "shopping", "clothes", "shoes"],
    "Travel": ["flight", "hotel", "booking", "irctc", "trip", "airbnb"],
}


def auto_categorize(description: str, categories: list["Category"]) -> Category | None:
    """Return the first user category whose keywords match the description."""
    text = description.lower().strip()
    if not text:
        return None

    by_name = {c.name.lower(): c for c in categories}
    for cat_name, words in KEYWORDS.items():
        if any(w in text for w in words):
            match = by_name.get(cat_name.lower())
            if match:
                return match

    # Fallback: user typed something close to one of their own category names
    for c in categories:
        if c.name.lower() in text or text in c.name.lower():
            return c
    return None
