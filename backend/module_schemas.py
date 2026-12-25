from datetime import date
from decimal import Decimal
from typing import Optional, Literal

from pydantic import BaseModel, Field


class GoalCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = Field(default="", max_length=5000)
    category: str = Field(default="Personal", max_length=50)
    target_date: Optional[date] = None
    progress: int = Field(default=0, ge=0, le=100)


class GoalUpdate(BaseModel):
    progress: int = Field(ge=0, le=100)


class LearningCreate(BaseModel):
    topic: str = Field(min_length=1, max_length=200)
    duration_minutes: int = Field(gt=0, le=1440)
    notes: str = Field(default="", max_length=5000)
    log_date: date = Field(default_factory=date.today)


class FitnessCreate(BaseModel):
    activity: str = Field(min_length=1, max_length=100)
    duration_minutes: int = Field(gt=0, le=1440)
    notes: str = Field(default="", max_length=5000)
    log_date: date = Field(default_factory=date.today)


class TransactionCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    amount: Decimal = Field(
        gt=0, max_digits=12, decimal_places=2
    )
    transaction_type: Literal["income", "expense"]
    category: str = Field(min_length=1, max_length=50)
    transaction_date: date = Field(default_factory=date.today)


class JournalCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    content: str = Field(min_length=1, max_length=20000)
    mood: str = Field(default="Neutral", max_length=30)
    entry_date: date = Field(default_factory=date.today)
