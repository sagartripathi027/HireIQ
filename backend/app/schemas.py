from typing import Optional

from pydantic import BaseModel, EmailStr, Field, ConfigDict, field_validator


# ---------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------
class RegisterRequest(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=72)
    skills: list[str] = Field(default_factory=list, max_length=50)
    targetRole: str = Field(min_length=1, max_length=120)
    experience: str = Field(min_length=1, max_length=30)

    @field_validator("name", "targetRole", "experience")
    @classmethod
    def strip_non_empty(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty or whitespace.")
        return cleaned

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()

    @field_validator("password")
    @classmethod
    def validate_password_bytes(cls, value: str) -> str:
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Password must not exceed 72 UTF-8 bytes.")
        return value


class LoginRequest(BaseModel):
    email: EmailStr
    password: str

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    name: str
    email: EmailStr


class UserOut(BaseModel):
    id: int
    name: str
    email: EmailStr
    model_config = ConfigDict(from_attributes=True)


# ---------------------------------------------------------------------
# Profile
# ---------------------------------------------------------------------
class EducationItem(BaseModel):
    degree: str = Field(min_length=1, max_length=160)
    school: Optional[str] = Field(default="", max_length=160)
    year: Optional[str] = Field(default="", max_length=40)


class ExperienceItem(BaseModel):
    role: str = Field(min_length=1, max_length=160)
    company: Optional[str] = Field(default="", max_length=160)
    duration: Optional[str] = Field(default="", max_length=60)


class ProfileUpdate(BaseModel):
    """Matches the fields sent by updateProfile() across signup.html and
    profile.html. All fields optional since callers send partial updates."""
    name: Optional[str] = Field(default=None, min_length=1, max_length=120)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(default=None, max_length=30)
    location: Optional[str] = Field(default=None, max_length=120)
    bio: Optional[str] = Field(default=None, max_length=2000)
    targetRole: Optional[str] = Field(default=None, max_length=120)
    experience: Optional[str] = Field(default=None, max_length=30)
    preferredLocation: Optional[str] = Field(default=None, max_length=120)
    jobTypePref: Optional[str] = Field(default=None, max_length=30)
    skills: Optional[list[str]] = Field(default=None, max_length=50)
    education: Optional[list[EducationItem]] = Field(default=None, max_length=20)
    experienceHistory: Optional[list[ExperienceItem]] = Field(default=None, max_length=30)
    profileCompletion: Optional[int] = None  # backend recalculates authoritatively

    @field_validator("name")
    @classmethod
    def strip_name(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Name cannot be empty or whitespace.")
        return cleaned

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: Optional[EmailStr]) -> Optional[str]:
        return str(value).strip().lower() if value is not None else None


class ProfileOut(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = ""
    location: Optional[str] = ""
    bio: Optional[str] = ""
    targetRole: Optional[str] = ""
    experience: Optional[str] = ""
    preferredLocation: Optional[str] = ""
    jobTypePref: Optional[str] = ""
    skills: list[str] = []
    education: list[EducationItem] = []
    experienceHistory: list[ExperienceItem] = []
    resumeScore: int = 0
    profileCompletion: int = 20


# ---------------------------------------------------------------------
# Jobs
# ---------------------------------------------------------------------
class JobOut(BaseModel):
    id: str
    title: str
    company: str
    location: str
    type: str
    experience: str
    salary: Optional[str] = ""
    match: int
    skills: list[str]
    posted: str
    saved: bool = False
    applied: bool = False


class ApplyResponse(BaseModel):
    success: bool = True
    status: str = "Applied"


class SaveResponse(BaseModel):
    success: bool = True
    saved: bool


# ---------------------------------------------------------------------
# Resume
# ---------------------------------------------------------------------
class ResumeSummaryOut(BaseModel):
    id: int
    filename: str
    fileType: str
    sizeBytes: int
    uploadedAt: str


class ResumeAnalysisOut(BaseModel):
    score: int
    extractedSkills: list[str]
    strengths: list[str]
    missingSkills: list[str]
    recommendations: list[str]


# ---------------------------------------------------------------------
# Dashboard
# ---------------------------------------------------------------------
class ActivityItem(BaseModel):
    text: str
    time: str


class DashboardOut(BaseModel):
    profileCompletion: int
    resumeScore: int
    careerMatch: int
    totalApplications: int
    savedJobsCount: int
    interviews: int
    rejections: int
    recommendedJobs: list[JobOut]
    skillGaps: list[str]
    recentActivity: list[ActivityItem]


class SkillGapsOut(BaseModel):
    targetRole: str
    yourSkills: list[str]
    gaps: list[str]
