from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .api.launch_readiness import router as launch_readiness_router
from .api.api_v1.endpoints import router as submission_copilot_router
from .routers import auth
from .routers import stores
from .routers import action_engine  # Import the action engine router
from .routers import workspace  # AI Growth Workspace router
from .routers import daily_brief  # Daily Brief router
from .routers import execution  # Execution Engine router (Phase 4)
from .routers import workflows  # Workflow Automation router (Phase 5)
from .core.config import settings
from .services import execution_registry
from .services.gemini_execution_engine import GeminiExecutionEngine

app = FastAPI(
    title="FounderOS API",
    description="The Operating System for AI-Native Founders",
    version="0.1.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://founderos-6ld.pages.dev",
        "http://localhost",
        "http://localhost:3000",
        "http://localhost:5000",
        "http://localhost:5173",
        "http://localhost:8080",
    ],
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(launch_readiness_router)
app.include_router(auth.router)
app.include_router(stores.router)  # Include the stores router
app.include_router(action_engine.router)  # Include the action engine router
app.include_router(submission_copilot_router, prefix="/api/v1")  # Include submission copilot router
app.include_router(workspace.router, prefix="/api/v1")  # AI Growth Workspace endpoints
app.include_router(daily_brief.router, prefix="/api/v1")  # Daily Brief endpoint
app.include_router(execution.router, prefix="/api/v1")  # Execution Engine (Phase 4)
app.include_router(workflows.router, prefix="/api/v1")  # Workflow Automation (Phase 5)

# Phase 6: install the real Gemini engine behind the ExecutionEngine protocol.
# Without an API key the stub stays active so local dev degrades gracefully
# (and honestly: stub results are labeled engine="stub").
if settings.GEMINI_API_KEY:
    execution_registry.set_engine(GeminiExecutionEngine())

@app.get("/")
async def root():
    return {"message": "Welcome to FounderOS API"}

@app.get("/health")
async def health_check():
    return {"status": "healthy"}