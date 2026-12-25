from pydantic import BaseModel, ConfigDict, Field, field_validator



class RecommendIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    need: str | None = None
    budget: str | None = None
    priority: str | None = None

    @field_validator("need", "budget", "priority", mode="before")
    @classmethod
    def blank_is_none(cls, value):
        if isinstance(value, str):
            value = value.strip()
            return value or None
        return value


class ChatIn(BaseModel):
    model_config = ConfigDict(extra="forbid")
    message: str
    session_id: str | None = Field(default=None, max_length=64)

    @field_validator("message")
    @classmethod
    def clean(cls, value):
        value = " ".join(value.split())
        if not 1 <= len(value) <= 300:
            raise ValueError("Câu hỏi cần từ 1 đến 300 ký tự.")
        return value

