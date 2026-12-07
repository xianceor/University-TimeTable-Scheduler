# Installation & Local Setup Guide

Follow this step-by-step guide to set up and run the **AI-Based University Timetable Management System** on macOS, Linux, or Windows.

---

## Prerequisites

Ensure the following tools are installed on your machine:
- **Python**: v3.10+ (Tested on v3.14)
- **Node.js**: v18+ (Tested on v26)
- **npm**: v9+

---

## Backend Installation (Python FastAPI)

1. Open a terminal and navigate to the `backend` folder:
   ```bash
   cd backend
   ```

2. Create a virtual environment:
   ```bash
   python3 -m venv venv
   ```

3. Activate the virtual environment:
   - **macOS / Linux**:
     ```bash
     source venv/bin/activate
     ```
   - **Windows (PowerShell)**:
     ```powershell
     .\venv\Scripts\Activate.ps1
     ```

4. Install required Python packages:
   ```bash
   pip install -r requirements.txt
   ```

5. Start the FastAPI server:
   ```bash
   PYTHONPATH=. uvicorn app.main:app --port 8000 --reload
   ```

The backend server will run at `http://localhost:8000`. You can test the API interactive documentation at `http://localhost:8000/docs`.

---

## Frontend Installation (Next.js App Router)

1. Open a new terminal tab and navigate to the `frontend` folder:
   ```bash
   cd frontend
   ```

2. Install Node.js dependencies:
   ```bash
   npm install
   ```

3. Start the Next.js development server:
   ```bash
   npm run dev
   ```

The frontend application will start at `http://localhost:3000`.

---

## Accessing the Portal

1. Open your browser and go to `http://localhost:3000`.
2. Log in using default local admin credentials:
   - **Username**: `admin`
   - **Password**: `admin123`
3. Navigate to **Timetable Generator** and click **Start Timetable Generation** to run the Layer 2 CSP and Layer 3 GA algorithms!
