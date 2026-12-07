from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base, SessionLocal
from app.services.sharda_college_seeder import seed_sharda_college_data
from app.models import Timetable
from app.routers import auth, data, graph, solver, timetables, analytics, benchmark

# Create database tables
Base.metadata.create_all(bind=engine)

# Database tables are initialized via Base.metadata.create_all(bind=engine)


app = FastAPI(
    title="AI University Timetable Management System API",
    description="Backend API for Conflict-Free Timetable Generation using Hybrid CSP + Genetic Algorithm Architecture.",
    version="1.0.0"
)

# Configure CORS for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API Routers
app.include_router(auth.router)
app.include_router(data.router)
app.include_router(graph.router)
app.include_router(solver.router)
app.include_router(timetables.router)
app.include_router(analytics.router)
app.include_router(benchmark.router)

@app.get("/")
def root():
    return {
        "status": "online",
        "system": "AI-Based University Timetable Management System",
        "institution": "Sharda University",
        "documentation": "/docs"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
