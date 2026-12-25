from pydantic import (
    BaseModel, Field, ConfigDict, EmailStr
)


class UserCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=12, max_length=128)


class UserResponse(BaseModel):
    id: int
    name: str
    email: EmailStr

    model_config = ConfigDict(from_attributes=True)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class HabitCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    done: bool = False


class HabitUpdate(BaseModel):
    done: bool


class HabitResponse(BaseModel):
    id: int
    name: str
    done: bool

    model_config = ConfigDict(from_attributes=True)
