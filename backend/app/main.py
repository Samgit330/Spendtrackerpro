"""FastAPI application entry point."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app import models  # noqa: F401  (ensures tables register on Base)
from app.config import settings
from app.database import Base, engine
from app.routers import (
    analytics_routes,
    auth_routes,
    budgets_routes,
    categories_routes,
    predictions_routes,
    reports_routes,
    transactions_routes,
    users_routes,
)

app = FastAPI(title=settings.PROJECT_NAME, version="1.0.0")

# Dev-friendly CORS (tighten origins before production deployment)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

API = "/api"
app.include_router(auth_routes.router, prefix=API)
app.include_router(users_routes.router, prefix=API)
app.include_router(categories_routes.router, prefix=API)
app.include_router(transactions_routes.router, prefix=API)
app.include_router(budgets_routes.router, prefix=API)
app.include_router(analytics_routes.router, prefix=API)
app.include_router(predictions_routes.router, prefix=API)
app.include_router(reports_routes.router, prefix=API)


@app.on_event("startup")
def on_startup():
    # Creates missing tables automatically (MySQL DB itself must exist first).
    Base.metadata.create_all(bind=engine)


@app.get("/")
def root():
    return {"app": settings.PROJECT_NAME, "docs": "/docs"}
