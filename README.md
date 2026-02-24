# Alumni Nexus - Alumni Social Website

A professional alumni social platform built with Flask + HTML/CSS/JavaScript.
This project includes a modern startup-style landing page, animated UI, and backend APIs for communication.

## Features

- Professional, responsive website design for desktop and mobile
- Animated sections (scroll reveal, floating card, live pulse indicators)
- Communication Hub for alumni-to-alumni message posting
- Contact form integrated with backend API
- Flask backend with validation and JSON API responses
- In-memory storage for messages and contact requests

## Tech Stack

- Backend: Python, Flask
- Frontend: HTML5, CSS3, Vanilla JavaScript
- Storage: In-memory Python data structures

## Project Structure

```text
alumni social website/
|-- app.py              # Flask backend
|-- index.html          # Main frontend page
|-- styles.css          # Styling and animations
|-- script.js           # Frontend API integration + UI logic
|-- requirements.txt    # Python dependencies
`-- README.md           # Project documentation
```

## Requirements

- Python 3.10+
- pip

## Installation

1. Open terminal in project folder:

```bash
cd "f:\alumni social website"
```

2. Optional but recommended: create and activate virtual environment:

```bash
python -m venv .venv
.venv\Scripts\activate
```

3. Install dependencies:

```bash
pip install -r requirements.txt
```

## Storage Behavior

- Messages and contacts are stored in memory.
- Data resets when the server restarts.

## Run the Project

```bash
python app.py
```

Open in browser:

- http://127.0.0.1:5001

## API Endpoints

### 1) Get all messages

- GET `/api/messages`

### 2) Create a message

- POST `/api/messages`
- Body:

```json
{
  "name": "Arjun Rao",
  "role": "Alumni Mentor",
  "message": "Happy to help with interview prep this week."
}
```

### 3) Submit contact request

- POST `/api/contact`
- Body:

```json
{
  "name": "Sasi",
  "email": "sasi@university.edu",
  "organization": "Growth University"
}
```

## Useful Commands

Install dependencies:

```bash
pip install -r requirements.txt
```

Run backend:

```bash
python app.py
```

Verify backend syntax:

```bash
python -m py_compile app.py
```

## Current Limitations

- No authentication/login system yet
- Messages are global feed (no private channels yet)
- No admin dashboard for moderation yet

## Suggested Next Upgrades

- Add user authentication (alumni/admin)
- Add private/direct messaging and channels
- Add profile pages and advanced alumni search filters
- Add PostgreSQL for production use
- Deploy with production WSGI server and environment variables

## License

This project is for educational and startup prototype use.
