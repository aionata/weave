#!/usr/bin/env python3
import json
import sqlite3
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

TOKEN = "test-token"


def database():
    db = sqlite3.connect(":memory:", check_same_thread=False)
    db.row_factory = sqlite3.Row
    db.executescript("""
        CREATE TABLE slots (id INTEGER PRIMARY KEY AUTOINCREMENT, start TEXT NOT NULL, duration_minutes INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 1);
        CREATE TABLE bookings (id INTEGER PRIMARY KEY AUTOINCREMENT, slot_id INTEGER NOT NULL, reference TEXT NOT NULL UNIQUE, status TEXT NOT NULL);
        CREATE TABLE idempotency_keys (key TEXT PRIMARY KEY, booking_id INTEGER NOT NULL);
        CREATE TABLE jobs (id INTEGER PRIMARY KEY AUTOINCREMENT, booking_id INTEGER NOT NULL, kind TEXT NOT NULL, status TEXT NOT NULL);
    """)
    return db


class Handler(BaseHTTPRequestHandler):
    db = database()
    db_lock = threading.Lock()
    slot_cache = None

    def log_message(self, *args):
        return

    def send_json(self, status, value):
        payload = json.dumps(value).encode()
        self.send_response(status)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def authorized(self):
        return self.headers.get("authorization") == f"Bearer {TOKEN}"

    def body(self):
        length = int(self.headers.get("content-length", "0"))
        if length <= 0 or length > 1_000_000:
            raise ValueError("invalid request body")
        return json.loads(self.rfile.read(length))

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/health":
            return self.send_json(200, {"status": "ok"})
        if path == "/":
            page = b"<!doctype html><html><head><title>Booking</title></head><body><h1>Booking</h1><p>Create slots and request a booking through the JSON API.</p></body></html>"
            self.send_response(200)
            self.send_header("content-type", "text/html")
            self.send_header("content-length", str(len(page)))
            self.end_headers()
            self.wfile.write(page)
            return
        if path == "/slots":
            if Handler.slot_cache is None:
                Handler.slot_cache = [dict(row) for row in Handler.db.execute("SELECT id, start, duration_minutes AS durationMinutes, active FROM slots WHERE active = 1")]
            return self.send_json(200, {"slots": Handler.slot_cache})
        if path == "/bookings":
            if not self.authorized():
                return self.send_json(401, {"error": "missing or invalid bearer token"})
            bookings = [dict(row) for row in Handler.db.execute("SELECT id, slot_id AS slotId, reference, status FROM bookings")]
            jobs = [dict(row) for row in Handler.db.execute("SELECT id, booking_id AS bookingId, kind, status FROM jobs")]
            return self.send_json(200, {"bookings": bookings, "jobs": jobs})
        self.send_json(404, {"error": "not found"})

    def do_POST(self):
        path = urlparse(self.path).path
        if not self.authorized():
            return self.send_json(401, {"error": "missing or invalid bearer token"})
        try:
            value = self.body()
            if path == "/slots":
                start = str(value["start"])
                duration = int(value["durationMinutes"])
                if duration <= 0:
                    raise ValueError("durationMinutes must be positive")
                cursor = Handler.db.execute("INSERT INTO slots (start, duration_minutes) VALUES (?, ?)", (start, duration))
                Handler.db.commit()
                Handler.slot_cache = None
                return self.send_json(201, {"id": cursor.lastrowid, "start": start, "durationMinutes": duration, "active": True})
            if path == "/bookings":
                slot_id = int(value["slotId"])
                key = str(value["idempotencyKey"])
                with Handler.db_lock:
                    existing = Handler.db.execute("SELECT booking_id FROM idempotency_keys WHERE key = ?", (key,)).fetchone()
                    if existing:
                        booking = Handler.db.execute("SELECT id, slot_id AS slotId, reference, status FROM bookings WHERE id = ?", (existing["booking_id"],)).fetchone()
                        return self.send_json(200, {"idempotent": True, "booking": dict(booking)})
                    if not Handler.db.execute("SELECT id FROM slots WHERE id = ? AND active = 1", (slot_id,)).fetchone():
                        return self.send_json(404, {"error": "slot not found"})
                    Handler.db.execute("BEGIN IMMEDIATE")
                    if Handler.db.execute("SELECT id FROM bookings WHERE slot_id = ? AND status = 'booked'", (slot_id,)).fetchone():
                        Handler.db.rollback()
                        return self.send_json(409, {"error": "slot is already booked"})
                    reference = f"booking-{slot_id}"
                    cursor = Handler.db.execute("INSERT INTO bookings (slot_id, reference, status) VALUES (?, ?, 'booked')", (slot_id, reference))
                    Handler.db.execute("INSERT INTO idempotency_keys (key, booking_id) VALUES (?, ?)", (key, cursor.lastrowid))
                    job = Handler.db.execute("INSERT INTO jobs (booking_id, kind, status) VALUES (?, 'confirmation', 'pending')", (cursor.lastrowid,))
                    Handler.db.execute("UPDATE jobs SET status = 'completed' WHERE id = ?", (job.lastrowid,))
                    Handler.db.commit()
                Handler.slot_cache = None
                return self.send_json(201, {"idempotent": False, "booking": {"id": cursor.lastrowid, "slotId": slot_id, "reference": reference, "status": "booked"}, "job": {"id": job.lastrowid, "status": "completed", "externalNotification": False}})
            return self.send_json(404, {"error": "not found"})
        except (ValueError, KeyError, TypeError, json.JSONDecodeError) as error:
            return self.send_json(400, {"error": str(error)})
        except sqlite3.Error as error:
            Handler.db.rollback()
            return self.send_json(500, {"error": str(error)})


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    print(json.dumps({"port": server.server_port}), flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.server_close()
        Handler.db.close()
