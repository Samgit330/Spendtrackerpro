"""Category CRUD."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user
from app.models import Category, Transaction, User
from app.schemas import CategoryCreate, CategoryOut, CategoryUpdate

router = APIRouter(prefix="/categories", tags=["Categories"])


def _get_owned_category(db: Session, user: User, category_id: int) -> Category:
    category = (
        db.query(Category)
        .filter(Category.id == category_id, Category.user_id == user.id)
        .first()
    )
    if not category:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Category not found")
    return category


@router.get("", response_model=list[CategoryOut])
def list_categories(
    type: str | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(Category).filter(Category.user_id == current_user.id)
    if type in ("income", "expense"):
        query = query.filter(Category.type == type)
    return query.order_by(Category.type.desc(), Category.name).all()


@router.post("", response_model=CategoryOut, status_code=status.HTTP_201_CREATED)
def create_category(
    payload: CategoryCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exists = (
        db.query(Category)
        .filter(
            Category.user_id == current_user.id,
            Category.type == payload.type,
            Category.name.ilike(payload.name),
        )
        .first()
    )
    if exists:
        raise HTTPException(status.HTTP_409_CONFLICT, f"'{payload.name}' already exists")

    category = Category(user_id=current_user.id, **payload.model_dump())
    db.add(category)
    db.commit()
    db.refresh(category)
    return category


@router.put("/{category_id}", response_model=CategoryOut)
def update_category(
    category_id: int,
    payload: CategoryUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    category = _get_owned_category(db, current_user, category_id)
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(category, field, value)
    db.commit()
    db.refresh(category)
    return category


@router.delete("/{category_id}", status_code=status.HTTP_200_OK)
def delete_category(
    category_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    category = _get_owned_category(db, current_user, category_id)
    in_use = db.query(Transaction).filter(Transaction.category_id == category.id).count()
    if in_use:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            f"Cannot delete: {in_use} transaction(s) use this category",
        )
    db.delete(category)
    db.commit()
    return {"message": "Category deleted"}
