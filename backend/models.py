from sqlalchemy import (
    Column, Integer, String, Boolean,
    Text, Date, DateTime, ForeignKey,
    Numeric, UniqueConstraint, func
)
from database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True)
    name = Column(String(100), nullable=False)
    email = Column(
        String(255), unique=True,
        index=True, nullable=False
    )
    password_hash = Column(Text, nullable=False)
    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )


class Habit(Base):
    __tablename__ = "habits"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id"),
        index=True, nullable=False
    )
    name = Column(String(200), nullable=False)
    done = Column(Boolean, default=False, nullable=False)


class HabitLog(Base):
    __tablename__ = "habit_logs"

    id = Column(Integer, primary_key=True)
    user_id = Column(
        Integer, ForeignKey("users.id"),
        nullable=False, index=True
    )
    habit_id = Column(
        Integer,
        ForeignKey("habits.id", ondelete="CASCADE"),
        nullable=False
    )
    log_date = Column(Date, nullable=False)
    completed = Column(Boolean, default=False)

    __table_args__ = (
        UniqueConstraint(
            "habit_id", "log_date",
            name="uq_habit_date"
        ),
    )


class Goal(Base):
    __tablename__ = "goals"

    id = Column(Integer, primary_key=True)
    user_id = Column(
        Integer, ForeignKey("users.id"),
        nullable=False, index=True
    )
    title = Column(String(200), nullable=False)
    description = Column(Text, default="")
    category = Column(String(50), default="Personal")
    target_date = Column(Date, nullable=True)
    progress = Column(Integer, default=0)
    completed = Column(Boolean, default=False)


class LearningLog(Base):
    __tablename__ = "learning_logs"

    id = Column(Integer, primary_key=True)
    user_id = Column(
        Integer, ForeignKey("users.id"),
        nullable=False, index=True
    )
    topic = Column(String(200), nullable=False)
    duration_minutes = Column(Integer, nullable=False)
    notes = Column(Text, default="")
    log_date = Column(Date, nullable=False)


class FitnessLog(Base):
    __tablename__ = "fitness_logs"

    id = Column(Integer, primary_key=True)
    user_id = Column(
        Integer, ForeignKey("users.id"),
        nullable=False, index=True
    )
    activity = Column(String(100), nullable=False)
    duration_minutes = Column(Integer, nullable=False)
    notes = Column(Text, default="")
    log_date = Column(Date, nullable=False)


class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True)
    user_id = Column(
        Integer, ForeignKey("users.id"),
        nullable=False, index=True
    )
    title = Column(String(200), nullable=False)
    amount = Column(Numeric(12, 2), nullable=False)
    transaction_type = Column(String(20), nullable=False)
    category = Column(String(50), nullable=False)
    transaction_date = Column(Date, nullable=False)


class JournalEntry(Base):
    __tablename__ = "journal_entries"

    id = Column(Integer, primary_key=True)
    user_id = Column(
        Integer, ForeignKey("users.id"),
        nullable=False, index=True
    )
    title = Column(String(200), nullable=False)
    content = Column(Text, nullable=False)
    mood = Column(String(30), default="Neutral")
    entry_date = Column(Date, nullable=False)
