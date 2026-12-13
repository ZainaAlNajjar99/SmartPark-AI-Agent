# SmartPark AI Backend

## Overview

The SmartPark AI backend is built with Python, FastAPI, SQLite, and GPT-4o-mini through OpenRouter.

It supports intelligent parking search, reservation management, function calling, conversation context, and human approval before confirming or cancelling reservations.

## 1. Create the Virtual Environment

From the backend folder:

```bash
python3 -m venv .venv
```

macOS and Linux:

```bash
source .venv/bin/activate
```

Windows Git Bash:

```bash
source .venv/Scripts/activate
```

Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

Install the required dependencies:

```bash
pip install -r requirements.txt
```

## 2. Configure OpenRouter

Copy `.env.example` to `.env` and configure the following variables:

```env
OPENAI_API_KEY=your_openrouter_api_key_here
OPENAI_BASE_URL=https://openrouter.ai/api/v1
OPENAI_MODEL=openai/gpt-4o-mini
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Use an authorized OpenRouter API key.

Keep the API key in the backend `.env` file only. Never expose it in React or commit it to GitHub.

The optional SMARTPARK_DB_PATH variable should be omitted unless a custom database path is required.

## 3. Run the Backend

```bash
python -m uvicorn main:app --reload --port 8000
```

Check the backend health endpoint:

http://127.0.0.1:8000/health

The response should include:

```json
{
  "status": "ok",
  "provider": "openrouter",
  "model": "openai/gpt-4o-mini",
  "openaiConfigured": true,
  "database": "smartpark.db"
}
```

The interactive API documentation is available at:

http://127.0.0.1:8000/docs

## 4. Connect the React Frontend

In the React project root, create `.env.local` and configure:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Restart Vite after modifying the environment file.

Both the frontend and backend servers must remain running.

## 5. AI Agent Tools

| Tool | Purpose |
|---|---|
| search_parking | Search available parking spaces |
| prepare_booking | Prepare a pending reservation |
| confirm_booking | Confirm an approved reservation |
| list_my_bookings | Retrieve user reservations |
| prepare_cancellation | Prepare a cancellation request |
| confirm_cancellation | Confirm an approved cancellation |

The agent uses the OpenAI Python SDK and Chat Completions API with function calling through OpenRouter.

## 6. Database

SQLite stores parking locations, parking spaces, reservations, pending bookings, and pending cancellations.

The database is initialized automatically when the backend starts.

## 7. Safety Mechanisms

- Explicit approval before AI-driven booking confirmation.
- Explicit approval before AI-driven cancellation.
- Pending request expiration after 15 minutes.
- Rejection of recognized negative responses.
- Validation of parking locations and slot identifiers.
- Detection of overlapping reservations on the same visit date.
- Prevention of new pending requests from recognized confirmation-only messages.
- API credentials stored outside the frontend.

## 8. Limitations

- Parking availability and occupancy are simulated.
- Reservations are not connected to real parking operators.
- Real-time sensors and payment systems are not implemented.
- Authentication is not implemented.
- The application uses a shared demonstration user identity.
- AI functionality requires internet connectivity and valid OpenRouter API access.
- The system is an educational prototype, not a production-ready service.
