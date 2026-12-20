# SmartPark AI — Intelligent Parking Agent

## 1. Project Overview

SmartPark AI is an intelligent parking management prototype that helps users find suitable parking spaces, compare parking options, and manage reservations through a natural language AI assistant.

The application integrates a React frontend, a Python FastAPI backend, an SQLite database, and GPT-4o-mini through OpenRouter.

The system is designed as an AI agent rather than a traditional chatbot because the language model can independently select tools, retrieve database information, and perform multi-step tasks with user approval.

## 2. Problem Statement

Finding a suitable parking space can be time-consuming, especially in crowded locations such as shopping malls, airports, universities, and hospitals.

Users may have difficulty comparing parking prices, identifying available spaces, and managing reservations.

SmartPark AI provides a conversational interface that simplifies these tasks through intelligent decision-making and automated tool execution.

## 3. Target Users

- Drivers searching for parking spaces.
- Shopping mall visitors.
- University students and visitors.
- Airport travelers.
- Hospital visitors.

## 4. Project Objectives

- Simplify parking search and reservation management.
- Allow users to interact through natural language.
- Retrieve parking information from a structured database.
- Enable LLM-based decision-making and tool selection.
- Require explicit human approval before confirming or cancelling reservations.
- Handle missing information and invalid requests safely.

## 5. Main Features

- Interactive parking dashboard.
- Eight simulated parking locations.
- Interactive parking floor maps.
- Parking price comparison.
- AI-powered parking search.
- Reservation preparation and confirmation.
- Booking retrieval and cancellation.
- Conversation history.
- Human approval safeguards.
- Error handling.
- Arabic right-to-left user interface.

## 6. Technologies Used

| Technology | Purpose |
|---|---|
| React | Frontend user interface |
| JavaScript | Frontend application logic |
| Vite | Frontend development server |
| CSS | Interface styling |
| React Markdown | AI response formatting |
| Python | Backend programming |
| FastAPI | REST API |
| Uvicorn | Backend server |
| SQLite | Parking and booking database |
| GPT-4o-mini | Large language model |
| OpenRouter | LLM API provider |
| OpenAI Python SDK | LLM communication and function calling |
| python-dotenv | Environment variable management |
| Git and GitHub | Version control and collaboration |

## 7. System Architecture

```mermaid
flowchart TD
    A[User] --> B[React Frontend]
    B --> C[FastAPI Backend]
    C --> D[SmartPark AI Agent]
    D <--> E[GPT-4o-mini via OpenRouter]
    D --> F[Tool Dispatcher]

    F --> G[Search Parking]
    F --> H[Prepare Booking]
    F --> I[Confirm Booking]
    F --> J[List Bookings]
    F --> K[Prepare Cancellation]
    F --> L[Confirm Cancellation]

    G <--> M[(SQLite Database)]
    H <--> M
    I <--> M
    J <--> M
    K <--> M
    L <--> M

    H --> N[Human Approval]
    K --> N
    N --> A
    D --> C
    C --> B
```

## 8. AI Agent Workflow

1. The user submits a natural language request through the frontend.
2. The frontend sends the message and conversation history to the FastAPI backend.
3. The backend provides system instructions, conversation context, and available tools to the language model.
4. The language model decides whether a tool is required and selects the appropriate function.
5. The backend executes the selected Python function.
6. The function retrieves or updates information in the SQLite database.
7. The tool result is returned to the language model.
8. The agent may execute additional tools when necessary.
9. The final response is displayed in the chatbot interface.

Reservation confirmation and cancellation require explicit user approval.

The agent execution loop is limited to six model iterations per request.

## 9. Agent Tools

| Tool | Function |
|---|---|
| search_parking | Searches available parking spaces using location, floor, price, and visit information |
| prepare_booking | Creates a pending reservation |
| confirm_booking | Confirms a pending reservation after explicit approval |
| list_my_bookings | Retrieves saved booking records |
| prepare_cancellation | Creates a pending cancellation request |
| confirm_cancellation | Cancels a reservation after explicit approval |

## 10. AI Agent Features

### Tool Use

The language model automatically selects and calls appropriate Python functions according to the user's request.

### Retrieval

The agent retrieves parking information and booking records from the SQLite database.

### Multi-Step Reasoning

The agent can perform dependent operations, such as searching for parking, preparing a reservation, and requesting confirmation.

### Human Approval

Reservations and cancellations follow a two-step confirmation process.

The backend checks explicit approval before executing confirmation tools. Recognized rejection messages invalidate pending requests.

### Conversation Memory

The agent uses recent conversation history to understand follow-up messages and retain information such as the selected location, date, time, and duration.

## 11. Database Design

The SQLite database contains five main tables:

- locations
- slots
- bookings
- pending_bookings
- pending_cancellations

The database is initialized automatically when the backend starts.

Parking inventory, prices, and occupancy information are simulated for educational purposes.

## 12. Main Design Decisions

### Decision 1: LLM Function Calling

We selected function calling instead of a single-prompt chatbot.

Reason:

Function calling allows the language model to select tools and retrieve actual database information rather than generating unsupported parking information.

### Decision 2: SQLite Database

We selected SQLite for local storage.

Reason:

SQLite is lightweight, requires no separate database server, and allows the application to run on a normal laptop.

### Decision 3: Human Approval Before Actions

We implemented a two-step confirmation process for reservations and cancellations.

Reason:

This reduces unintended changes and allows users to review reservation details before approving an action.

## 13. Error Handling and Safety

The application includes safeguards for:

- Unknown parking locations.
- Invalid booking identifiers.
- Missing reservation details.
- Invalid dates and durations.
- Unavailable parking spaces.
- Overlapping reservations on the same visit date.
- Expired pending confirmation requests.
- Rejected reservations.
- API communication errors.

The backend also restricts recognized confirmation messages from creating new pending reservation or cancellation requests.

## 14. Testing

The following manual tests were performed during development.

| ID | Test input or scenario | Expected result | Observed result | Status |
|---|---|---|---|---|
| T01 | Search for parking at Mall of Egypt | Retrieve parking options from SQLite | Parking options returned | Pass |
| T02 | Reserve A-001 at Mall of Egypt, B1, December 18, 2026, 17:00, for 2 hours | Prepare a pending reservation costing 50 EGP | Reservation prepared | Pass |
| T03 | Explicitly confirm the reservation | Save a confirmed booking | Booking confirmed | Pass |
| T04 | Request existing bookings | Retrieve saved reservation records | Booking records retrieved | Pass |
| T05 | Request cancellation of an existing booking | Prepare cancellation without immediately changing the booking status | Pending cancellation prepared | Pass |
| T06 | Explicitly confirm cancellation | Change booking status to cancelled | Cancellation completed | Pass |
| T07 | Search for a nonexistent parking location | Return no matching locations | No matching locations returned | Pass |
| T08 | Cancel booking SP-99999999 | Explain that the booking does not exist | Invalid booking handled | Pass |
| T09 | Provide reservation information across multiple messages | Retain previous location information | City Stars retained in conversation context | Pass |
| T10 | Reject a pending reservation and attempt to confirm it | Do not create or confirm a new reservation | Safeguard passed in final manual test | Pass |
| T11 | Reserve A-003 at City Stars without supplying its internal ID | Resolve the location and prepare the reservation | Reservation prepared successfully | Pass |
| T12 | Open the bookings page | Distinguish confirmed and cancelled reservations | Correct status labels displayed | Pass |

### Test Evidence

The [testing report](testing-evidence/TESTING_REPORT.md) records the 13 backend and 2 Chromium checks run against this archive, with links to new screenshots and logs. The run used a mocked AI provider and fresh SQLite databases. The [historical photo index](testing-evidence/README.md) describes the original development evidence.

## 15. Installation and Setup

### Prerequisites

- Node.js 20 or later
- npm
- Python 3.10 or later
- Authorized OpenRouter API access

### Frontend Setup

From the project root:

```bash
npm install
```

Create a file named `.env.local` in the project root:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Start the frontend:

```bash
npm run dev
```

Open:

http://localhost:5173

### Backend Setup

Open a separate terminal:

```bash
cd backend
python3 -m venv .venv
```

Activate the environment on macOS or Linux:

```bash
source .venv/bin/activate
```

On Windows:

```bash
.venv\Scripts\activate
```

Install the dependencies:

```bash
pip install -r requirements.txt
```

Create `backend/.env` using the provided `.env.example`.

Configure the following variables:

```env
OPENAI_API_KEY=
OPENAI_BASE_URL=https://openrouter.ai/api/v1
OPENAI_MODEL=openai/gpt-4o-mini
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Insert an authorized API key into the local environment file.

Start the backend:

```bash
python -m uvicorn main:app --reload --port 8000
```

Backend health endpoint:

http://127.0.0.1:8000/health

Interactive API documentation:

http://127.0.0.1:8000/docs

Both frontend and backend servers must remain running.

## 16. API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /health | Backend health and configuration |
| POST | /api/chat | AI agent communication |
| GET | /api/locations | Retrieve parking locations |
| GET | /api/bookings | Retrieve reservations |
| POST | /api/bookings | Create a reservation through the interface |
| DELETE | /api/bookings/{booking_id} | Cancel a reservation |

## 17. Project Structure

```text
smartpark-ai-react/
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   ├── .env.example
│   └── README.md
├── src/
│   ├── App.jsx
│   ├── api.js
│   ├── data.js
│   └── styles.css
├── package.json
├── index.html
├── ASSETS.md
└── README.md
```

## 18. Project Limitations

- Parking availability, occupancy, and prices are simulated.
- The system is not connected to physical parking sensors.
- Reservations are educational demonstrations, not real parking reservations.
- Authentication and individual user accounts are not implemented.
- The backend uses a shared demonstration user identity.
- Conversation memory is limited to recent messages.
- The LLM requires internet connectivity and valid API access.
- Confirmation safeguards support a limited set of recognized phrases.
- Pending requests are not isolated by authenticated user and conversation.
- Overlap validation does not fully handle reservations crossing midnight.
- The parking map and dashboard contain illustrative frontend data.
- Payment processing is not implemented.

## 19. Future Improvements

- Integration with real parking sensors.
- User authentication.
- Real-time parking availability.
- Secure payment integration.
- GPS and navigation services.
- Improved reservation validation.
- Persistent conversation memory.
- Multi-user and conversation-specific authorization.

## 20. Team Contributions

| Team Member | Contribution |
|---|---|
| Jamal | AI agent and Backend Development|
| Shahd | Fronted Integration and Functional Testing|
| Zeina | Architecture, Documentation and Projecct Integration|

## 21. Academic Integrity and AI Assistance

AI-assisted development tools, including ChatGPT, were used during implementation, debugging, testing, and documentation preparation.

Team members are responsible for understanding, verifying, and explaining their respective contributions.

External libraries and frameworks are listed in the Technologies Used section.

Photographic assets and source information are documented in ASSETS.md.

## 22. API Key Security

API keys must never be included in frontend source code or committed to GitHub.

Secret credentials must be stored in the local backend/.env file.

The repository includes an .env.example template without secret credentials.

---

SmartPark AI — AI Agents Final Project

MIT Program for Gazan Students at AUC

Fall 2026
