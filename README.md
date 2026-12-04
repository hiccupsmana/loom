# Student Stress Management Assistant

A responsive, student-friendly wellbeing web app prototype for a Class 12 capstone project.

## Features
- Friendly dashboard with a daily mood check-in
- AI chat companion powered by the OpenAI API (server-side key handling)
- Guided 60-second breathing exercise
- Simple study planner with task creation and completion
- Quick wellbeing toolkit and supportive reminders
- Responsive desktop/mobile layout
- Local browser storage for planner tasks and mood check-ins

## Requirements
- Python 3.10+
- An OpenAI API key (optional; app runs in demo mode without one)

## Run locally

### Windows
1. Extract the ZIP.
2. Open the extracted folder in VS Code or File Explorer.
3. Open a terminal in that folder.
4. Create a virtual environment:
   ```bash
   py -m venv .venv
   .venv\\Scripts\\activate
   ```
5. Install packages:
   ```bash
   pip install -r requirements.txt
   ```
6. Copy `.env.example` to `.env`.
7. Open `.env` and paste your API key after `OPENAI_API_KEY=`.
8. Start the app:
   ```bash
   python app.py
   ```
9. Open http://127.0.0.1:5000 in your browser.

If you skip the API key, the app still opens and AI chat shows a demo-mode response.

## Important API-key safety
- Never paste your API key into `static/` JavaScript or HTML.
- Never commit `.env` to GitHub or share it in screenshots.
- The backend reads the key from `.env`; the browser never receives it.

## Capstone scope and limitations
This is a learning prototype, not a medical or crisis-care service. It does not diagnose, monitor, or treat mental-health conditions. The app encourages students to seek help from trusted adults or qualified school support when needed. Avoid entering personal or identifying information. Data saved by the planner and mood check-in stays in the current browser using localStorage.

## Suggested next development stages
1. Add a consent and privacy screen suitable for the school's project requirements.
2. Conduct supervised usability testing with teacher approval.
3. Add a proper database only if required, with a documented retention and access policy.
4. Review safeguarding language and escalation contacts with the school before any real student deployment.
