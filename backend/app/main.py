from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .api.launch_readiness import router as launch_readiness_router
from .api.api_v1.endpoints import router as submission_copilot_router
from .routers import auth
from .routers import stores
from .routers import action_engine  # Import the action engine router

app = FastAPI(
    title="FounderOS API",
    description="The Operating System for AI-Native Founders",
    version="0.1.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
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

@app.get("/")
async def root():
    return {"message": "Welcome to FounderOS API"}

@app.get("/health")
async def health_check():
    return {"status": "healthy"}