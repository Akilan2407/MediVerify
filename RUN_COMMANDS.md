# How to Run MediVerify

This guide provides the exact commands needed to run both the backend API and frontend application.

## Prerequisites
- Open two separate terminal windows (PowerShell).
- Ensure you are in the project root directory: `c:\Users\Akilan.AKILAN-SP\Desktop\Project\MediVerify`

---

## 1. Run the Backend API

In the **first terminal**, activate the virtual environment and start the backend server:

```powershell
# 1. Activate the virtual environment
.\venv\Scripts\Activate.ps1

# 2. Run the FastAPI server
uvicorn api.main:app --reload --host 0.0.0.0 --port 8000
```
*The backend API will be available at [http://localhost:8000](http://localhost:8000).*
*Swagger Documentation will be available at [http://localhost:8000/docs](http://localhost:8000/docs).*

---

## 2. Run the Frontend Application

In the **second terminal**, navigate to the frontend directory and start the Vite development server:

```powershell
# 1. Navigate to the frontend directory
cd frontend

# 2. Start the development server
npm run dev
```
*The frontend application will be available at [http://localhost:5173](http://localhost:5173).*

---

## Optional: Running Tests

To run the offline test suite (no database required):

```powershell
.\venv\Scripts\Activate.ps1
pytest tests/ -v --ignore=tests/test_api.py
```
