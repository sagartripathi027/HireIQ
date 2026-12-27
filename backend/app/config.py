from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

_INSECURE_SECRET_DEFAULTS = {
    "dev-secret-change-me",
    "change-this-to-a-long-random-string-in-production",
    "secret",
    "changeme",
}


class Settings(BaseSettings):
    environment: str = "development"
    database_url: str = "sqlite:///./hireiq.db"

    secret_key: str = "dev-secret-change-me"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = Field(default=1440, ge=1)

    cors_origins: str = (
        "http://localhost:5173,http://127.0.0.1:5173,"
        "http://localhost:5500,http://127.0.0.1:5500,"
        "http://localhost:3000,http://127.0.0.1:3000"
    )

    upload_dir: str = "uploads/resumes"
    max_resume_size_mb: int = Field(default=5, ge=1, le=50)

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def is_production(self) -> bool:
        return self.environment.strip().lower() == "production"

    @model_validator(mode="after")
    def validate_production_settings(self) -> "Settings":
        if self.is_production:
            if (
                not self.secret_key
                or self.secret_key in _INSECURE_SECRET_DEFAULTS
                or len(self.secret_key) < 32
            ):
                raise ValueError(
                    "SECRET_KEY must be set to a random value of at least 32 characters in production."
                )
            if "*" in self.cors_origin_list:
                raise ValueError(
                    "CORS_ORIGINS cannot contain '*' when allow_credentials is enabled in production."
                )
        return self


settings = Settings()
