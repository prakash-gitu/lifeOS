from fastapi import FastAPI, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text

import models
import schemas

from database import get_db
from auth import get_current_user
from auth_routes import router as auth_router


app = FastAPI(
    title="LifeOS API",
    version="0.3.0"
)

app.include_router(auth_router)


@app.get("/")
def home():
    return {
        "application": "LifeOS",
        "version": "0.3.0",
        "status": "running"
    }


@app.get("/health")
def health(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))

    return {
        "status": "healthy",
        "database": "connected"
    }


@app.get(
    "/habits",
    response_model=list[schemas.HabitResponse]
)
def get_habits(
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    return db.query(models.Habit).filter(
        models.Habit.user_id == user.id
    ).order_by(models.Habit.id).all()


@app.post(
    "/habits",
    response_model=schemas.HabitResponse,
    status_code=201
)
def create_habit(
    habit: schemas.HabitCreate,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    record = models.Habit(
        user_id=user.id,
        name=habit.name,
        done=habit.done
    )

    db.add(record)
    db.commit()
    db.refresh(record)

    return record


@app.put(
    "/habits/{habit_id}",
    response_model=schemas.HabitResponse
)
def update_habit(
    habit_id: int,
    habit: schemas.HabitUpdate,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    record = db.query(models.Habit).filter(
        models.Habit.id == habit_id,
        models.Habit.user_id == user.id
    ).first()

    if record is None:
        raise HTTPException(
            status_code=404,
            detail="Habit not found"
        )

    record.done = habit.done

    db.commit()
    db.refresh(record)

    return record


@app.delete("/habits/{habit_id}")
def delete_habit(
    habit_id: int,
    db: Session = Depends(get_db),
    user: models.User = Depends(get_current_user)
):
    record = db.query(models.Habit).filter(
        models.Habit.id == habit_id,
        models.Habit.user_id == user.id
    ).first()

    if record is None:
        raise HTTPException(
            status_code=404,
            detail="Habit not found"
        )

    db.delete(record)
    db.commit()

    return {"message": "Habit deleted"}
    from module_routes import router as module_router

from module_routes import router as module_router
app.include_router(module_router)
