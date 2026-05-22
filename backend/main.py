from fastapi import FastAPI, HTTPException, Depends, status, UploadFile, File, Form
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.requests import Request
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import os
import sys

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.database import init_db, get_db
from backend.routers import alumnos, profesores, aulas, notas, matriculas, usuarios, circulares
from backend.auth import verify_token

app = FastAPI(title="Colegio Santo Ángel - Sistema de Gestión", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static files
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
app.mount("/static", StaticFiles(directory=os.path.join(BASE_DIR, "frontend/static")), name="static")

os.makedirs(os.path.join(BASE_DIR, "data/uploads"), exist_ok=True)
app.mount("/uploads", StaticFiles(directory=os.path.join(BASE_DIR, "data/uploads")), name="uploads")

templates = Jinja2Templates(directory=os.path.join(BASE_DIR, "frontend/templates"))

# Routers
app.include_router(usuarios.router, prefix="/api/usuarios", tags=["usuarios"])
app.include_router(alumnos.router, prefix="/api/alumnos", tags=["alumnos"])
app.include_router(profesores.router, prefix="/api/profesores", tags=["profesores"])
app.include_router(aulas.router, prefix="/api/aulas", tags=["aulas"])
app.include_router(notas.router, prefix="/api/notas", tags=["notas"])
app.include_router(matriculas.router, prefix="/api/matriculas", tags=["matriculas"])
app.include_router(circulares.router, prefix="/api/circulares", tags=["circulares"])

@app.on_event("startup")
async def startup_event():
    init_db()

@app.get("/", response_class=HTMLResponse)
async def root(request: Request):
    return templates.TemplateResponse("login.html", {"request": request})

@app.get("/app", response_class=HTMLResponse)
async def main_app(request: Request):
    return templates.TemplateResponse("app.html", {"request": request})

if __name__ == "__main__":
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)
