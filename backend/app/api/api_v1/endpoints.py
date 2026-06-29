"""
API v1 endpoints registration.
"""

from fastapi import APIRouter

from .submission_copilot import router as submission_copilot
from . import apps, upload
from app.routers import competitors
from app.routers import reviews
from app.routers import founder_briefing
from app.routers import founder_advisor
from app.routers import action_engine

router = APIRouter()

# Include submission copilot endpoints
router.include_router(
    submission_copilot,
    prefix="/submission-copilot",
    tags=["submission-copilot"]
)

# Include apps endpoints
router.include_router(
    apps.router,
    prefix="/apps",
    tags=["apps"]
)

# Include upload endpoints
router.include_router(
    upload.router,
    prefix="/apps",
    tags=["uploads"]
)

# Include competitors endpoints
router.include_router(
    competitors.router,
    prefix="",
    tags=["competitors"]
)

# Include reviews endpoints
router.include_router(
    reviews.router,
    prefix="/reviews",
    tags=["reviews"]
)

# Include founder briefing endpoints
router.include_router(
    founder_briefing.router,
    prefix="/founder-briefing",
    tags=["founder-briefing"]
)

# Include founder advisor endpoints
router.include_router(
    founder_advisor.router,
    prefix="/founder-advisor",
    tags=["founder-advisor"]
)

# Include action engine endpoints
router.include_router(
    action_engine.router,
    prefix="/action-engine",
    tags=["action-engine"]
)

submission_copilot_router = router