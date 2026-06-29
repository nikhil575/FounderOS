from fastapi import FastAPI
from .app.routers import auth

app = FastAPI(
    title="FounderOS API",
    description="API for FounderOS platform",
    version="0.1.0",
)

app.include_router(auth.router)
