"""Juniper Kitchen: local CPAN 359 demonstration server. Run: python3 app.py"""
from contextlib import closing
from datetime import datetime, timezone
from http.cookies import SimpleCookie, CookieError
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
import time

BASE = Path(__file__).resolve().parent
DB = os.environ.get("ORDERS_DB", str(BASE / "orders.sqlite3"))
PORT = int(os.environ.get("PORT", "8765"))
SESSION_AGE = 8 * 60 * 60
STATIC = {
    "/": ("index.html", "text/html"),
    "/index.html": ("index.html", "text/html"),
    "/app.js": ("app.js", "text/javascript"),
    "/food.js": ("food.js", "text/javascript"),
    "/style.css": ("style.css", "text/css"),
}

# Prices are integer cents throughout, including the saved price for each line.
MENU = [
    (1, "Maple chicken bowl", "Bowls", "Maple-glazed chicken, brown rice, kale and pickled onion.", 1450),
    (2, "Roasted squash soup", "Sides", "Butternut squash, ginger, toasted seeds and a swirl of cream.", 700),
    (3, "Harvest grain bowl", "Bowls", "Quinoa, sweet potato, chickpeas and lemon tahini.", 1325),
    (4, "Pesto chicken sandwich", "Sandwiches", "Grilled chicken, basil pesto, tomato and provolone on ciabatta.", 1250),
    (5, "Garden wrap", "Sandwiches", "Hummus, cucumber, roasted peppers and crisp greens.", 1100),
    (6, "Rosemary potatoes", "Sides", "Oven-roasted baby potatoes with rosemary and sea salt.", 575),
    (7, "Lemon iced tea", "Drinks", "Black tea brewed in-house with fresh lemon.", 350),
    (8, "Cranberry spritz", "Drinks", "Cranberry juice, lime and sparkling water.", 425),
]
DEMO_USERS = [
    ("Maya Chen", "customer@juniper.test", "customer"),
    ("Sam Patel", "staff@juniper.test", "staff"),
    ("Alex Rivera", "driver@juniper.test", "driver"),
    ("Jordan Lee", "driver2@juniper.test", "driver"),
]


def now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def connect():
    db = sqlite3.connect(DB, timeout=10)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys=ON")
    return db


def password_hash(password, salt):
    return hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 600_000)


def add_user(db, name, email, password, role):
    salt = secrets.token_bytes(16)
    return db.execute(
        "INSERT INTO users(name,email,role,salt,digest) VALUES(?,?,?,?,?)",
        (name, email, role, salt, password_hash(password, salt)),
    ).lastrowid


def initialize():
    with closing(connect()) as db, db:
        db.executescript("""
        CREATE TABLE IF NOT EXISTS users(
            id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE COLLATE NOCASE NOT NULL,
            role TEXT NOT NULL CHECK(role IN ('customer','staff','driver')),
            salt BLOB NOT NULL, digest BLOB NOT NULL
        );
        CREATE TABLE IF NOT EXISTS sessions(
            digest TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), expires INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS menu(
            id INTEGER PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL,
            description TEXT NOT NULL, price INTEGER NOT NULL CHECK(price >= 0)
        );
        CREATE TABLE IF NOT EXISTS orders(
            id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL REFERENCES users(id),
            driver_id INTEGER REFERENCES users(id), status TEXT NOT NULL
                CHECK(status IN ('Placed','Accepted','Rejected','Preparing','Out for delivery','Delivered')),
            address TEXT NOT NULL, phone TEXT NOT NULL, notes TEXT NOT NULL,
            total INTEGER NOT NULL CHECK(total > 0), created TEXT NOT NULL, token TEXT NOT NULL,
            UNIQUE(customer_id, token),
            CHECK((status IN ('Out for delivery','Delivered')) = (driver_id IS NOT NULL))
        );
        CREATE TABLE IF NOT EXISTS lines(
            order_id INTEGER NOT NULL REFERENCES orders(id), item_id INTEGER NOT NULL REFERENCES menu(id),
            name TEXT NOT NULL, price INTEGER NOT NULL, qty INTEGER NOT NULL CHECK(qty BETWEEN 1 AND 99),
            PRIMARY KEY(order_id, item_id)
        );
        CREATE TABLE IF NOT EXISTS history(
            id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id),
            status TEXT NOT NULL, at TEXT NOT NULL, actor INTEGER NOT NULL REFERENCES users(id)
        );
        CREATE INDEX IF NOT EXISTS customer_orders ON orders(customer_id, id);
        CREATE INDEX IF NOT EXISTS driver_orders ON orders(driver_id, id);
        CREATE INDEX IF NOT EXISTS order_history ON history(order_id, id);
        """)
        db.executemany("INSERT OR IGNORE INTO menu VALUES(?,?,?,?,?)", MENU)
        for name, email, role in DEMO_USERS:
            if not db.execute("SELECT 1 FROM users WHERE email=?", (email,)).fetchone():
                add_user(db, name, email, "Juniper!42", role)  # Local classroom demo only.
        db.execute("DELETE FROM sessions WHERE expires <= ?", (int(time.time()),))


class RequestError(Exception):
    def __init__(self, message, code=400):
        super().__init__(message)
        self.code = code


def field(data, key, length, minimum=1):
    value = data.get(key, "")
    if not isinstance(value, str) or not minimum <= len(value.strip()) <= length:
        raise RequestError(f"Please check the {key} field.")
    return value.strip()


def sign_in(db, data, register):
    email = field(data, "email", 254).lower()
    password = data.get("password")
    if not isinstance(password, str) or not 1 <= len(password) <= 256:
        raise RequestError("Enter a valid password.")
    if register:
        name = field(data, "name", 80)
        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
            raise RequestError("Enter a valid email address.")
        if len(password) < 8:
            raise RequestError("Use a password of at least 8 characters.")
        if "confirm" in data and password != data["confirm"]:
            raise RequestError("The passwords do not match.")
        try:
            uid = add_user(db, name, email, password, "customer")
        except sqlite3.IntegrityError:
            raise RequestError("That email is already registered. Please sign in.", 409)
    else:
        row = db.execute("SELECT * FROM users WHERE email=?", (email,)).fetchone()
        if not row or not hmac.compare_digest(password_hash(password, row["salt"]), row["digest"]):
            raise RequestError("The email or password is incorrect.", 401)
        uid = row["id"]
    return dict(db.execute("SELECT id,name,email,role FROM users WHERE id=?", (uid,)).fetchone())


def orders(db, user, number=None):
    where = {"customer": "o.customer_id=?", "driver": "o.driver_id=?", "staff": "1=1"}[user["role"]]
    args = [] if user["role"] == "staff" else [user["id"]]
    if number is not None:
        where += " AND o.id=?"
        args.append(number)
    rows = db.execute("""
        SELECT o.id, o.customer_id, c.name customer, o.status, o.address, o.phone, o.notes,
               o.total, o.driver_id, d.name driver, o.created
        FROM orders o JOIN users c ON c.id=o.customer_id LEFT JOIN users d ON d.id=o.driver_id
        WHERE """ + where + " ORDER BY o.id DESC", args)
    result = []
    for row in rows:
        order = dict(row)
        key = (row["id"],)
        order["items"] = [dict(i) for i in db.execute(
            "SELECT item_id id,name,qty,price FROM lines WHERE order_id=? ORDER BY item_id", key)]
        order["history"] = [dict(h) for h in db.execute(
            "SELECT status,at FROM history WHERE order_id=? ORDER BY id", key)]
        result.append(order)
    return result


def place_order(db, user, data):
    address = field(data, "address", 300, 5)
    phone = field(data, "phone", 35)
    if not re.fullmatch(r"[0-9 +().-]+", phone) or not 10 <= len(re.sub(r"\D", "", phone)) <= 15:
        raise RequestError("Enter a phone number with 10 to 15 digits.")
    notes = field(data, "notes", 500, 0)
    token = field(data, "token", 128)
    cart = data.get("items")
    if not isinstance(cart, list) or not 1 <= len(cart) <= len(MENU):
        raise RequestError("Select at least one menu item.")
    lines = {}
    for line in cart:
        if not isinstance(line, dict):
            raise RequestError("Check your cart.")
        item, qty = line.get("id"), line.get("qty")
        if type(item) is not int or not 1 <= item <= len(MENU) or item in lines:
            raise RequestError("Check your menu items.")
        if type(qty) is not int or not 1 <= qty <= 99:
            raise RequestError("Quantity must be between 1 and 99.")
        menu = db.execute("SELECT name,price FROM menu WHERE id=?", (item,)).fetchone()
        if not menu:
            raise RequestError("A menu item is no longer available.")
        lines[item] = (menu["name"], menu["price"], qty)
    existing = db.execute("SELECT id FROM orders WHERE customer_id=? AND token=?",
                          (user["id"], token)).fetchone()
    if existing:
        original = orders(db, user, existing["id"])[0]
        if (original["address"], original["phone"], original["notes"]) != (address, phone, notes) or (
            {i["id"]: i["qty"] for i in original["items"]} != {k: v[2] for k, v in lines.items()}
        ):
            raise RequestError("This checkout was already used for another order.", 409)
        return original
    total = sum(price * qty for _, price, qty in lines.values())
    number = db.execute("SELECT COALESCE(MAX(id),1000)+1 FROM orders").fetchone()[0]
    at = now()
    db.execute("""INSERT INTO orders(id,customer_id,status,address,phone,notes,total,created,token)
                  VALUES(?,?,'Placed',?,?,?,?,?,?)""",
               (number, user["id"], address, phone, notes, total, at, token))
    db.executemany("INSERT INTO lines(order_id,item_id,name,price,qty) VALUES(?,?,?,?,?)",
                   [(number, item, *values) for item, values in lines.items()])
    db.execute("INSERT INTO history(order_id,status,at,actor) VALUES(?,'Placed',?,?)",
               (number, at, user["id"]))
    return orders(db, user, number)[0]


def advance(db, user, number, data):
    row = db.execute("SELECT status, driver_id FROM orders WHERE id=?", (number,)).fetchone()
    if row is None:
        raise RequestError("Order not found.", 404)
    current, driver = row
    new = field(data, "status", 32)
    if user["role"] == "staff":
        transitions = {"Placed": ("Accepted", "Rejected"), "Accepted": ("Preparing",),
                       "Preparing": ("Out for delivery",)}
        if new not in transitions.get(current, ()):
            raise RequestError("This action is no longer available. Refresh the order.", 409)
        if new == "Out for delivery":
            driver = data.get("driver_id")
            if type(driver) is not int or not 0 < driver < 2**63 or not db.execute(
                "SELECT 1 FROM users WHERE id=? AND role='driver'", (driver,)
            ).fetchone():
                raise RequestError("Select an available driver.")
    elif user["role"] == "driver" and driver == user["id"]:
        if current != "Out for delivery" or new != "Delivered":
            raise RequestError("Only an active delivery can be completed.", 409)
    else:
        raise RequestError("This order is not assigned to you.", 403)
    db.execute("UPDATE orders SET status=?,driver_id=? WHERE id=?", (new, driver, number))
    db.execute("INSERT INTO history(order_id,status,at,actor) VALUES(?,?,?,?)",
               (number, new, now(), user["id"]))
    return orders(db, user, number)[0]


def session_key(token):
    return hashlib.sha256(token.encode()).hexdigest()


def api(db, path, method, data, old_token):
    key = session_key(old_token)
    current = db.execute("""SELECT u.id,u.name,u.email,u.role FROM users u
                            JOIN sessions s ON s.user_id=u.id WHERE s.digest=? AND s.expires>?""",
                         (key, int(time.time()))).fetchone()
    user = dict(current) if current else None
    if method == "GET" and path == "/api/me":
        return {"user": user}, None
    if method == "POST" and path in ("/api/login", "/api/register", "/api/logout"):
        db.execute("DELETE FROM sessions WHERE digest=? OR expires<=?", (key, int(time.time())))
        if path == "/api/logout":
            return {"user": None}, ""
        user = sign_in(db, data, path == "/api/register")
        token = secrets.token_urlsafe(32)
        db.execute("INSERT INTO sessions VALUES(?,?,?)",
                   (session_key(token), user["id"], int(time.time()) + SESSION_AGE))
        return {"user": user}, token
    if not user:
        raise RequestError("Please sign in.", 401)
    role = user["role"]
    if method == "GET" and path == "/api/menu":
        return {"items": [dict(i) for i in db.execute("SELECT * FROM menu ORDER BY id")]}, None
    if method == "GET" and path == "/api/orders":
        return {"orders": orders(db, user)}, None
    if method == "GET" and path == "/api/drivers" and role == "staff":
        return {"drivers": [dict(i) for i in db.execute(
            "SELECT id,name FROM users WHERE role='driver' ORDER BY id")]}, None
    if method == "POST" and path == "/api/orders" and role == "customer":
        return {"order": place_order(db, user, data)}, None
    match = re.fullmatch(r"/api/orders/([0-9]{1,15})", path)
    if match:
        number = int(match.group(1))
        if method == "GET":
            visible = orders(db, user, number)
            if not visible:
                raise RequestError("Order not found.", 404)
            return {"order": visible[0]}, None
        if method == "POST" and role in ("staff", "driver"):
            return {"order": advance(db, user, number, data)}, None
    raise RequestError("You cannot perform this action.", 403)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        # Don’t log query strings, headers or request bodies on this local server.
        pass

    def send(self, code, body, mime="application/json", cookie=None):
        if isinstance(body, dict):
            body = json.dumps(body, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", mime + "; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        if cookie is not None:
            age = SESSION_AGE if cookie else 0
            self.send_header("Set-Cookie", f"juniper={cookie}; HttpOnly; SameSite=Strict; Path=/; Max-Age={age}")
        self.end_headers()
        self.wfile.write(body)

    def dispatch(self):
        path = urlsplit(self.path).path
        if self.command == "GET" and path in STATIC:
            filename, mime = STATIC[path]
            return self.send(200, (BASE / filename).read_bytes(), mime)
        if not path.startswith("/api/"):
            raise RequestError("Not found.", 404)
        cookies = SimpleCookie(self.headers.get("Cookie", ""))
        old = cookies["juniper"].value if "juniper" in cookies else ""
        data = {}
        if self.command == "POST":
            if self.headers.get("Origin") not in (None, "http://" + self.headers.get("Host", "")):
                raise RequestError("Cross-origin request refused.", 403)
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 <= size <= 64_000:
                raise RequestError("Request too large.", 413)
            if size:
                if self.headers.get_content_type() != "application/json":
                    raise RequestError("Expected JSON.", 415)
                data = json.loads(self.rfile.read(size))
                if not isinstance(data, dict):
                    raise RequestError("Expected a JSON object.")
        with closing(connect()) as db, db:
            # Serialize writes to prevent simultaneous decisions or duplicate checkouts.
            db.execute("BEGIN IMMEDIATE" if self.command == "POST" else "BEGIN")
            result, token = api(db, path, self.command, data, old)
        self.send(200, result, cookie=token)

    def do_GET(self):
        try:
            self.dispatch()
        except RequestError as error:
            self.send(error.code, {"error": str(error)})
        except (ValueError, CookieError, OverflowError, RecursionError):
            self.send(400, {"error": "Invalid request."})
        except (BrokenPipeError, ConnectionResetError):
            pass
        except (sqlite3.Error, OSError):
            self.send(500, {"error": "Unable to load the requested data."})

    do_POST = do_GET


if __name__ == "__main__":
    initialize()
    with ThreadingHTTPServer(("127.0.0.1", PORT), Handler) as server:
        print(f"Juniper Kitchen: http://127.0.0.1:{PORT}   (Ctrl+C to stop)", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
