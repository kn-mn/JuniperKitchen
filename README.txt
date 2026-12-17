Juniper Kitchen – CPAN 359 Sprint 3 Working Application
========================================================

PROJECT
  Delivery or Order Logistics System\
  CPAN 359 – Software Development Methodologies\
  Group2: Clarance Leung, Phuoc Huy Truong, Milana Rzazade, Alaa Attia\

FILES
  app.py        Python server (single-file backend + SQLite database)
  index.html    Main HTML shell
  style.css     Application styles
  app.js        Front-end logic and UI rendering
  food.js       SVG food illustrations for the menu
  DEMO_ACCOUNTS.txt  Demonstration login details

REQUIREMENTS
  Python 3.10 or later (no additional packages required)
  Any modern web browser (Chrome, Firefox, Safari, Edge)

HOW TO START
  1. Open a terminal.
  2. Navigate to this folder:
       cd path/to/JuniperKitchen
  3. Start the server:
       python3 app.py         (macOS and Linux)
       py -3 app.py           (Windows)
  4. Open your browser and go to:
       http://127.0.0.1:8765/
  5. Sign in with one of the accounts in DEMO_ACCOUNTS.txt
     or register a new customer account.

HOW TO STOP
  Press Ctrl+C in the terminal.

DATABASE
  The database file orders.sqlite3 is created automatically on the first run.
  All accounts and orders are stored there. Delete this file to reset to a
  clean state; the four demonstration accounts will be re-created on the
  next startup.

PORT CONFLICT
  If port 8765 is already in use, run:
    PORT=8766 python3 app.py
  Then open http://127.0.0.1:8766/ instead.
