from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func

from database import get_db
from auth import get_current_user

import models
import module_schemas as schemas


router = APIRouter(tags=["LifeOS Modules"])


def list_records(model, db, user):
    return db.query(model).filter(
        model.user_id == user.id
    ).order_by(model.id.desc()).all()


def create_record(model, data, db, user):
    record = model(
        user_id=user.id,
        **data.model_dump()
    )

    if model == models.Goal:
        record.completed = record.progress == 100

    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def find_record(model, record_id, db, user):
    record = db.query(model).filter(
        model.id == record_id,
        model.user_id == user.id
    ).first()

    if record is None:
        raise HTTPException(
            status_code=404,
            detail="Record not found"
        )

    return record


def remove_record(model, record_id, db, user):
    record = find_record(
        model, record_id, db, user
    )

    db.delete(record)
    db.commit()

    return {"message": "Record deleted"}


# GOALS

@router.get("/goals")
def goals(
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    return list_records(models.Goal, db, user)


@router.post("/goals", status_code=201)
def add_goal(
    data: schemas.GoalCreate,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    return create_record(models.Goal, data, db, user)


@router.put("/goals/{record_id}")
def update_goal(
    record_id: int,
    data: schemas.GoalUpdate,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    record = find_record(
        models.Goal, record_id, db, user
    )

    record.progress = data.progress
    record.completed = data.progress == 100

    db.commit()
    db.refresh(record)
    return record


@router.delete("/goals/{record_id}")
def delete_goal(
    record_id: int,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    return remove_record(
        models.Goal, record_id, db, user
    )


# CAREER AND LEARNING

@router.get("/learning")
def learning(
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    return list_records(models.LearningLog, db, user)


@router.post("/learning", status_code=201)
def add_learning(
    data: schemas.LearningCreate,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    return create_record(
        models.LearningLog, data, db, user
    )


@router.delete("/learning/{record_id}")
def delete_learning(
    record_id: int,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    return remove_record(
        models.LearningLog, record_id, db, user
    )


# FITNESS

@router.get("/fitness")
def fitness(
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    return list_records(models.FitnessLog, db, user)


@router.post("/fitness", status_code=201)
def add_fitness(
    data: schemas.FitnessCreate,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    return create_record(
        models.FitnessLog, data, db, user
    )


@router.delete("/fitness/{record_id}")
def delete_fitness(
    record_id: int,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    return remove_record(
        models.FitnessLog, record_id, db, user
    )


# FINANCE

@router.get("/transactions")
def transactions(
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    return list_records(
        models.Transaction, db, user
    )


@router.post("/transactions", status_code=201)
def add_transaction(
    data: schemas.TransactionCreate,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    return create_record(
        models.Transaction, data, db, user
    )


@router.delete("/transactions/{record_id}")
def delete_transaction(
    record_id: int,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    return remove_record(
        models.Transaction, record_id, db, user
    )


# JOURNAL

@router.get("/journal")
def journal(
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    return list_records(
        models.JournalEntry, db, user
    )


@router.post("/journal", status_code=201)
def add_journal(
    data: schemas.JournalCreate,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    return create_record(
        models.JournalEntry, data, db, user
    )


@router.delete("/journal/{record_id}")
def delete_journal(
    record_id: int,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    return remove_record(
        models.JournalEntry, record_id, db, user
    )


# DASHBOARD SUMMARY

@router.get("/dashboard")
def dashboard(
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    habits = db.query(models.Habit).filter(
        models.Habit.user_id == user.id
    ).all()

    goals = db.query(models.Goal).filter(
        models.Goal.user_id == user.id
    ).all()

    learning = db.query(
        func.sum(models.LearningLog.duration_minutes)
    ).filter(
        models.LearningLog.user_id == user.id
    ).scalar() or 0

    fitness = db.query(
        func.sum(models.FitnessLog.duration_minutes)
    ).filter(
        models.FitnessLog.user_id == user.id
    ).scalar() or 0

    income = db.query(
        func.sum(models.Transaction.amount)
    ).filter(
        models.Transaction.user_id == user.id,
        models.Transaction.transaction_type == "income"
    ).scalar() or 0

    expenses = db.query(
        func.sum(models.Transaction.amount)
    ).filter(
        models.Transaction.user_id == user.id,
        models.Transaction.transaction_type == "expense"
    ).scalar() or 0

    journal_count = db.query(
        models.JournalEntry
    ).filter(
        models.JournalEntry.user_id == user.id
    ).count()

    return {
        "name": user.name,
        "total_habits": len(habits),
        "completed_habits": sum(h.done for h in habits),
        "total_goals": len(goals),
        "completed_goals": sum(
            bool(g.completed) for g in goals
        ),
        "learning_minutes": learning,
        "fitness_minutes": fitness,
        "income": str(income),
        "expenses": str(expenses),
        "balance": str(income - expenses),
        "journal_entries": journal_count
    }
