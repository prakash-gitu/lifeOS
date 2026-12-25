from sqlalchemy import text, inspect
from database import engine, Base
import models

with engine.begin() as conn:
    inspector = inspect(conn)

    if inspector.has_table("habits"):
        columns = [
            c["name"]
            for c in inspector.get_columns("habits")
        ]

        if "user_id" not in columns:
            conn.execute(text(
                "CREATE SCHEMA IF NOT EXISTS legacy"
            ))

            conn.execute(text(
                "ALTER TABLE public.habits SET SCHEMA legacy"
            ))

            print("Existing habits safely archived")

    Base.metadata.create_all(bind=conn)

print("Database migration completed")
