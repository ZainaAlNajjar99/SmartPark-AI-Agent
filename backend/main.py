import json
import os
import re
import sqlite3
import uuid
from contextlib import closing
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")
DB_PATH = Path(os.getenv("SMARTPARK_DB_PATH", str(BASE_DIR / "smartpark.db")))
from openai import OpenAI

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "").strip()
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "openai/gpt-4o-mini").strip()
OPENAI_BASE_URL = os.getenv(
    "OPENAI_BASE_URL", "https://openrouter.ai/api/v1"
).strip()

client = OpenAI(
    api_key=OPENAI_API_KEY,
    base_url=OPENAI_BASE_URL
) if OPENAI_API_KEY else None
app = FastAPI(title="SmartPark AI Backend", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        item.strip() for item in os.getenv(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",") if item.strip()
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

# The current UI has no authentication yet. Replace this demo identity with the
# authenticated user ID when login is implemented; never trust a client-supplied
# user ID in a public deployment.
DEMO_USER_ID = "demo-user"

LOCATIONS = [
    {"id": "moe", "name": "مول مصر", "name_en": "Mall of Egypt", "city": "6 أكتوبر", "address": "طريق الواحات، مدينة 6 أكتوبر", "price": 25, "floors": ["B2", "B1", "G", "P1"]},
    {"id": "moa", "name": "مول العرب", "name_en": "Mall of Arabia", "city": "6 أكتوبر", "address": "ميدان جهينة، مدينة 6 أكتوبر", "price": 20, "floors": ["B1", "G", "P1", "P2"]},
    {"id": "cfc", "name": "كايرو فستيفال سيتي", "name_en": "Cairo Festival City", "city": "القاهرة الجديدة", "address": "شارع التسعين، القاهرة الجديدة", "price": 30, "floors": ["B2", "B1", "G"]},
    {"id": "stars", "name": "سيتي ستارز", "name_en": "City Stars", "city": "مدينة نصر", "address": "شارع عمر بن الخطاب، مدينة نصر", "price": 25, "floors": ["B2", "B1", "G"]},
    {"id": "almaza", "name": "سيتي سنتر ألماظة", "name_en": "City Centre Almaza", "city": "مصر الجديدة", "address": "طريق السويس، مصر الجديدة", "price": 20, "floors": ["B1", "G", "P1"]},
    {"id": "airport", "name": "مطار القاهرة الدولي", "name_en": "Cairo International Airport", "city": "القاهرة", "address": "مطار القاهرة الدولي", "price": 40, "floors": ["P1", "P2", "P3", "P4"]},
    {"id": "auc", "name": "الجامعة الأمريكية بالقاهرة", "name_en": "AUC New Cairo", "city": "القاهرة الجديدة", "address": "شارع الجامعة، التجمع الخامس", "price": 15, "floors": ["G", "P1"]},
    {"id": "hospital", "name": "مستشفى السلام الدولي", "name_en": "As-Salam International Hospital", "city": "المعادي", "address": "كورنيش المعادي، القاهرة", "price": 15, "floors": ["B1", "G"]},
]

SYSTEM_INSTRUCTIONS = """أنت SmartPark AI، وكيل ذكي متخصص في البحث عن مواقف السيارات وإدارة الحجوزات.
تحدث بالعربية المصرية الواضحة، ويمكنك استخدام أسماء المواقع كما هي.

قواعد العمل:
- Always use search_parking before preparing a booking.
- Use the exact location ID returned by search_parking, never the location name.
- Never invent location IDs, floor IDs, or parking slot IDs.
- Use plain text only. Do not use Markdown symbols, asterisks, or Markdown headings.
- Keep responses clear, concise, and professionally formatted.
- Clearly distinguish confirmed bookings from cancelled bookings.
- When asked for current bookings, show only confirmed bookings.
- Suggested parking slots are examples, not the total number of available slots.
- Always explain that parking availability is based on simulated database information.
- Never confirm a booking or cancellation without explicit user approval.
- استخدم الأدوات للوصول إلى بيانات المواقع والمواقف والحجوزات. لا تخترع حالة موقف أو سعراً أو رقم حجز.
- قاعدة البيانات الحالية بيانات تجريبية محلية وليست متصلة بحساسات حقيقية. وضّح ذلك عند عرض النتائج ولا تصفها بأنها إشغال مباشر.
- عند البحث، اطلب اسم الموقع أو المدينة إذا كانت الوجهة غير واضحة. اعرض خيارات محددة مع الطابق والمنطقة والسعر.
- قبل تجهيز حجز، تأكد من توفر الموقع والموقف والتاريخ ووقت الوصول والمدة. إذا نقصت معلومة، اسأل المستخدم ولا تخمّنها.
- بعد تجهيز الحجز، اعرض الموقع والموقف والطابق والتاريخ والوقت والمدة والسعر الإجمالي ورمز التأكيد (confirmationId) حرفياً، واطلب موافقة صريحة.
- لا تستدعِ confirm_booking إلا إذا وافق المستخدم صراحة في رسالته الحالية على تفاصيل الحجز المعلّق. كلمات مثل نعم/أوافق/أكد/تمام/نفّذ/احجزه أو yes/confirm/proceed قد تعد موافقة إذا كان السياق واضحاً. إذا عدّل المستخدم أي تفصيل أو ذكر وقتاً/تاريخاً/مدة مختلفة، لا تؤكد الحجز القديم.
- لا تلغِ أي حجز مباشرة. اعرض حجوزات المستخدم، ثم جهّز طلب الإلغاء واعرض رقم الحجز ورمز الإلغاء (cancellationId) حرفياً واطلب موافقة صريحة. لا تستدعِ confirm_cancellation إلا بعد موافقة صريحة في الرسالة الحالية.
- لا تكشف مفاتيح API أو الإعدادات الداخلية. لا تدّعِ أن الدفع الإلكتروني أو الحساسات أو قراءة اللوحات تعمل حالياً.
- إذا لم تتوفر بيانات أو أداة، قل ذلك بوضوح.
"""

TOOLS = [
    {
        "type": "function", "name": "search_parking",
        "description": "ابحث عن المواقف المتاحة في المواقع المسجلة، مع فلاتر اختيارية للموقع والطابق والسعر ووقت الزيارة.",
        "parameters": {
            "type": "object", "additionalProperties": False,
            "properties": {
                "location_query": {"type": ["string", "null"], "description": "اسم المول أو الموقع أو المدينة، أو null لعرض كل المواقع."},
                "location_id": {"type": ["string", "null"], "description": "معرف الموقع إذا كان معروفاً، وإلا null."},
                "floor": {"type": ["string", "null"], "description": "رمز الطابق مثل B1 أو G أو P1، أو null."},
                "max_price_per_hour": {"type": ["number", "null"], "description": "أعلى سعر للساعة، أو null."},
                "visit_date": {"type": ["string", "null"], "description": "تاريخ الزيارة بصيغة YYYY-MM-DD إذا حدده المستخدم، وإلا null."},
                "start_time": {"type": ["string", "null"], "description": "وقت الوصول بصيغة HH:MM إذا حدده المستخدم، وإلا null."},
                "duration_hours": {"type": ["integer", "null"], "description": "مدة الوقوف بالساعات إذا حددها المستخدم، وإلا null."}
            },
            "required": ["location_query", "location_id", "floor", "max_price_per_hour", "visit_date", "start_time", "duration_hours"]
        },
        "strict": True
    },
    {
        "type": "function", "name": "prepare_booking",
        "description": "أنشئ طلب حجز معلّقاً بعد اختيار المستخدم لموقف وتحديد التاريخ والوقت والمدة. لا ينفذ الحجز النهائي.",
        "parameters": {
            "type": "object", "additionalProperties": False,
            "properties": {
                "location_id": {"type": "string"},
                "floor": {"type": "string"},
                "slot_id": {"type": "string"},
                "visit_date": {"type": "string", "description": "YYYY-MM-DD"},
                "start_time": {"type": "string", "description": "HH:MM"},
                "duration_hours": {"type": "integer", "minimum": 1, "maximum": 12}
            },
            "required": ["location_id", "floor", "slot_id", "visit_date", "start_time", "duration_hours"]
        },
        "strict": True
    },
    {
        "type": "function", "name": "confirm_booking",
        "description": "أكد طلب الحجز المعلّق فقط بعد موافقة صريحة من المستخدم في الرسالة الحالية.",
        "parameters": {"type": "object", "additionalProperties": False, "properties": {"confirmation_id": {"type": "string"}}, "required": ["confirmation_id"]},
        "strict": True
    },
    {
        "type": "function", "name": "list_my_bookings",
        "description": "اعرض حجوزات المستخدم الحالية والسابقة.",
        "parameters": {"type": "object", "additionalProperties": False, "properties": {}, "required": []},
        "strict": True
    },
    {
        "type": "function", "name": "prepare_cancellation",
        "description": "جهز طلب إلغاء لحجز موجود، دون إلغاء نهائي، حتى تعرض التفاصيل وتطلب موافقة المستخدم.",
        "parameters": {"type": "object", "additionalProperties": False, "properties": {"booking_id": {"type": "string"}}, "required": ["booking_id"]},
        "strict": True
    },
    {
        "type": "function", "name": "confirm_cancellation",
        "description": "نفذ إلغاء الحجز المعلق فقط بعد موافقة صريحة من المستخدم في الرسالة الحالية.",
        "parameters": {"type": "object", "additionalProperties": False, "properties": {"cancellation_id": {"type": "string"}}, "required": ["cancellation_id"]},
        "strict": True
    },
]


def connect():
    connection = sqlite3.connect(DB_PATH, timeout=20)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def init_db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    with closing(connect()) as db:
        db.executescript("""
        CREATE TABLE IF NOT EXISTS locations (
            id TEXT PRIMARY KEY, name TEXT NOT NULL, name_en TEXT NOT NULL,
            city TEXT NOT NULL, address TEXT NOT NULL, price REAL NOT NULL
        );
        CREATE TABLE IF NOT EXISTS slots (
            id TEXT NOT NULL, location_id TEXT NOT NULL, floor TEXT NOT NULL,
            zone TEXT NOT NULL, base_status TEXT NOT NULL,
            PRIMARY KEY (location_id, floor, id),
            FOREIGN KEY (location_id) REFERENCES locations(id)
        );
        CREATE TABLE IF NOT EXISTS bookings (
            id TEXT PRIMARY KEY, user_id TEXT NOT NULL, location_id TEXT NOT NULL,
            location_name TEXT NOT NULL, location_city TEXT NOT NULL,
            floor TEXT NOT NULL, slot_id TEXT NOT NULL, zone TEXT NOT NULL,
            visit_date TEXT NOT NULL, start_time TEXT NOT NULL,
            duration_hours INTEGER NOT NULL, total REAL NOT NULL,
            status TEXT NOT NULL, created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS pending_bookings (
            confirmation_id TEXT PRIMARY KEY, user_id TEXT NOT NULL,
            location_id TEXT NOT NULL, floor TEXT NOT NULL, slot_id TEXT NOT NULL,
            visit_date TEXT NOT NULL, start_time TEXT NOT NULL,
            duration_hours INTEGER NOT NULL, expires_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS pending_cancellations (
            cancellation_id TEXT PRIMARY KEY, user_id TEXT NOT NULL,
            booking_id TEXT NOT NULL, expires_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id, status);
        CREATE INDEX IF NOT EXISTS idx_bookings_slot ON bookings(location_id, floor, slot_id, visit_date, status);
        """)
        for loc in LOCATIONS:
            db.execute(
                "INSERT OR IGNORE INTO locations(id,name,name_en,city,address,price) VALUES(?,?,?,?,?,?)",
                (loc["id"], loc["name"], loc["name_en"], loc["city"], loc["address"], loc["price"]),
            )
            for floor in loc["floors"]:
                for index in range(72):
                    zone = "A" if index < 24 else "B" if index < 48 else "C"
                    slot_id = f"{zone}-{index + 1:03d}"
                    seed = sum(ord(c) for c in loc["id"] + floor) + index * 17
                    status = "available" if seed % 100 < 62 else "occupied" if seed % 100 < 90 else "reserved"
                    db.execute(
                        "INSERT OR IGNORE INTO slots(id,location_id,floor,zone,base_status) VALUES(?,?,?,?,?)",
                        (slot_id, loc["id"], floor, zone, status),
                    )
        db.commit()


@app.on_event("startup")
def on_startup():
    init_db()


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    conversationId: str | None = None
    history: list[dict[str, Any]] = Field(default_factory=list)
    userId: str | None = None


class DirectBookingRequest(BaseModel):
    locationId: str
    floor: str
    slotId: str
    date: str
    time: str
    duration: int = Field(ge=1, le=12)


def parse_visit(visit_date: str, start_time: str, duration: int):
    try:
        start = datetime.strptime(f"{visit_date} {start_time}", "%Y-%m-%d %H:%M")
    except ValueError as exc:
        raise ValueError("التاريخ أو الوقت غير صحيح. استخدم YYYY-MM-DD و HH:MM.") from exc
    if start.date() < date.today():
        raise ValueError("لا يمكن إنشاء حجز بتاريخ سابق.")
    if duration < 1 or duration > 12:
        raise ValueError("مدة الحجز يجب أن تكون بين ساعة و12 ساعة.")
    return start, start + timedelta(hours=duration)


def has_overlap(db, location_id, floor, slot_id, visit_date, start_time, duration, exclude_booking=None):
    start, end = parse_visit(visit_date, start_time, duration)
    rows = db.execute(
        "SELECT id,start_time,duration_hours FROM bookings WHERE location_id=? AND floor=? AND slot_id=? AND visit_date=? AND status='confirmed'",
        (location_id, floor, slot_id, visit_date),
    ).fetchall()
    for row in rows:
        if exclude_booking and row["id"] == exclude_booking:
            continue
        existing_start = datetime.strptime(f"{visit_date} {row['start_time']}", "%Y-%m-%d %H:%M")
        existing_end = existing_start + timedelta(hours=row["duration_hours"])
        if start < existing_end and existing_start < end:
            return True
    return False


def location_dict(row):
    return {"id": row["id"], "name": row["name"], "nameEn": row["name_en"], "city": row["city"], "address": row["address"], "price": row["price"]}


def booking_dict(row):
    return {
        "id": row["id"], "locationId": row["location_id"], "locationName": row["location_name"],
        "locationCity": row["location_city"], "floor": row["floor"], "slotId": row["slot_id"],
        "zone": row["zone"], "date": row["visit_date"], "time": row["start_time"],
        "duration": row["duration_hours"], "total": row["total"], "status": row["status"],
        "createdAt": row["created_at"],
    }


def explicit_confirmation(text: str, allow_cancel: bool = False) -> bool:
    normalized = (text or "").strip().lower()
    normalized = re.sub(r"[.,!?،؟؛!]", " ", normalized)
    normalized = " ".join(normalized.split())

    booking_approvals = {
        "yes",
        "confirm",
        "confirm booking",
        "yes confirm booking",
        "نعم",
        "أيوه",
        "ايوه",
        "موافق",
        "موافقة",
        "أكد الحجز",
        "نعم أكد الحجز",
        "نعم أوافق على تفاصيل الحجز أكد الحجز",
        "أوافق على الحجز"
    }

    cancellation_approvals = {
        "confirm",
        "confirm cancellation",
        "yes confirm cancellation",
        "أكد الإلغاء",
        "نعم أكد الإلغاء",
        "نعم أوافق أكد الإلغاء",
        "أوافق على الإلغاء"
    }

    if allow_cancel:
        return normalized in cancellation_approvals

    return normalized in booking_approvals




def tool_search_parking(args):
    with closing(connect()) as db:
        sql = "SELECT * FROM locations WHERE 1=1"
        values = []
        if args.get("location_id"):
            sql += " AND id=?"; values.append(args["location_id"])
        elif args.get("location_query"):
            q = f"%{args['location_query'].strip()}%"
            sql += " AND (name LIKE ? OR name_en LIKE ? OR city LIKE ?)"; values.extend([q, q, q])
        if args.get("max_price_per_hour") is not None:
            sql += " AND price<=?"; values.append(float(args["max_price_per_hour"]))
        locs = db.execute(sql, values).fetchall()
        results = []
        for loc in locs:
            slot_sql = "SELECT * FROM slots WHERE location_id=? AND base_status='available'"
            slot_values = [loc["id"]]
            if args.get("floor"):
                slot_sql += " AND floor=?"; slot_values.append(args["floor"].upper())
            slots = db.execute(slot_sql + " ORDER BY floor,id", slot_values).fetchall()
            available = []
            for slot in slots:
                if args.get("visit_date") and args.get("start_time") and args.get("duration_hours"):
                    try:
                        if has_overlap(db, loc["id"], slot["floor"], slot["id"], args["visit_date"], args["start_time"], int(args["duration_hours"])):
                            continue
                    except ValueError:
                        return {"error": "التاريخ أو الوقت أو المدة غير صحيح."}
                available.append({"slotId": slot["id"], "floor": slot["floor"], "zone": slot["zone"]})
                if len(available) >= 6:
                    break
            if available:
                results.append({**location_dict(loc), "availableSampleCount": len(available), "suggestedSlots": available})
        return {"demoData": True, "note": "حالات المواقف بيانات تجريبية وليست قراءة حساسات مباشرة.", "locations": results[:10]}


def tool_prepare_booking(args, user_id):
    try:
        parse_visit(args["visit_date"], args["start_time"], int(args["duration_hours"]))
    except ValueError as exc:
        return {"error": str(exc)}
    with closing(connect()) as db:
        location_value = args["location_id"].strip()

        loc = db.execute(
            """SELECT * FROM locations
            WHERE LOWER(id) = LOWER(?)
            OR LOWER(name) = LOWER(?)
            OR LOWER(name_en) = LOWER(?)""",
            (location_value, location_value, location_value)
        ).fetchone()

        if loc:
            args["location_id"] = loc["id"]      
        if not loc:
            return {"error": "الموقع غير موجود في قاعدة البيانات."}
        slot = db.execute("SELECT * FROM slots WHERE location_id=? AND floor=? AND id=?", (args["location_id"], args["floor"].upper(), args["slot_id"].upper())).fetchone()
        if not slot:
            return {"error": "الموقف غير موجود في هذا الطابق."}
        if slot["base_status"] != "available":
            return {"error": "هذا الموقف غير متاح في بيانات العرض الحالية. ابحث عن موقف آخر."}
        if has_overlap(db, loc["id"], slot["floor"], slot["id"], args["visit_date"], args["start_time"], int(args["duration_hours"])):
            return {"error": "هذا الموقف لديه حجز متداخل في هذا الوقت. ابحث عن موقف آخر."}
        confirmation_id = "SPC-" + uuid.uuid4().hex[:10].upper()
        expires = (datetime.utcnow() + timedelta(minutes=15)).isoformat()
        db.execute("INSERT INTO pending_bookings VALUES(?,?,?,?,?,?,?,?,?)", (
            confirmation_id, user_id, loc["id"], slot["floor"], slot["id"], args["visit_date"], args["start_time"], int(args["duration_hours"]), expires
        ))
        db.commit()
        total = float(loc["price"]) * int(args["duration_hours"])
        return {
            "prepared": True, "confirmationId": confirmation_id,
            "booking": {"location": loc["name"], "city": loc["city"], "floor": slot["floor"], "slotId": slot["id"], "zone": slot["zone"], "date": args["visit_date"], "time": args["start_time"], "durationHours": int(args["duration_hours"]), "pricePerHour": loc["price"], "total": total, "currency": "EGP"},
            "message": "لم يتم الحجز بعد. اعرض التفاصيل واطلب موافقة صريحة من المستخدم. رمز التأكيد صالح لمدة 15 دقيقة."
        }


def tool_confirm_booking(args, user_id, current_message):
    if not explicit_confirmation(current_message):
        return {"confirmed": False, "needsUserApproval": True, "message": "أحتاج موافقة صريحة من المستخدم في الرسالة الحالية قبل تنفيذ الحجز."}
    with closing(connect()) as db:
        pending = db.execute("SELECT * FROM pending_bookings WHERE confirmation_id=? AND user_id=?", (args["confirmation_id"], user_id)).fetchone()
        if not pending:
            return {"confirmed": False, "error": "رمز التأكيد غير موجود أو لا يخص هذا المستخدم. أعد تجهيز الحجز."}
        if datetime.fromisoformat(pending["expires_at"]) < datetime.utcnow():
            db.execute("DELETE FROM pending_bookings WHERE confirmation_id=?", (args["confirmation_id"],)); db.commit()
            return {"confirmed": False, "error": "انتهت صلاحية طلب الحجز. أعد البحث وتجهيز الحجز."}
        try:
            if has_overlap(db, pending["location_id"], pending["floor"], pending["slot_id"], pending["visit_date"], pending["start_time"], pending["duration_hours"]):
                return {"confirmed": False, "error": "أصبح هذا الموقف محجوزاً في الوقت المحدد. ابحث عن خيار آخر."}
        except ValueError as exc:
            return {"confirmed": False, "error": str(exc)}
        loc = db.execute("SELECT * FROM locations WHERE id=?", (pending["location_id"],)).fetchone()
        slot = db.execute("SELECT * FROM slots WHERE location_id=? AND floor=? AND id=?", (pending["location_id"], pending["floor"], pending["slot_id"])).fetchone()
        booking_id = "SP-" + uuid.uuid4().hex[:8].upper()
        total = float(loc["price"]) * pending["duration_hours"]
        db.execute("INSERT INTO bookings VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)", (
            booking_id, user_id, loc["id"], loc["name"], loc["city"], pending["floor"], pending["slot_id"], slot["zone"],
            pending["visit_date"], pending["start_time"], pending["duration_hours"], total, "confirmed", datetime.utcnow().isoformat()
        ))
        db.execute("DELETE FROM pending_bookings WHERE confirmation_id=?", (args["confirmation_id"],))
        db.commit()
        row = db.execute("SELECT * FROM bookings WHERE id=?", (booking_id,)).fetchone()
        return {"confirmed": True, "booking": booking_dict(row), "message": "تم تسجيل الحجز في قاعدة بيانات SmartPark التجريبية."}


def tool_list_bookings(user_id):
    with closing(connect()) as db:
        rows = db.execute("SELECT * FROM bookings WHERE user_id=? ORDER BY created_at DESC LIMIT 30", (user_id,)).fetchall()
        return {"bookings": [booking_dict(row) for row in rows], "count": len(rows)}


def tool_prepare_cancellation(args, user_id):
    with closing(connect()) as db:
        booking = db.execute("SELECT * FROM bookings WHERE id=? AND user_id=? AND status='confirmed'", (args["booking_id"], user_id)).fetchone()
        if not booking:
            return {"prepared": False, "error": "لم أجد حجزاً مؤكداً بهذا الرقم لهذا المستخدم."}
        cancellation_id = "SPX-" + uuid.uuid4().hex[:10].upper()
        expires = (datetime.utcnow() + timedelta(minutes=15)).isoformat()
        db.execute("INSERT INTO pending_cancellations VALUES(?,?,?,?)", (cancellation_id, user_id, booking["id"], expires))
        db.commit()
        return {"prepared": True, "cancellationId": cancellation_id, "booking": booking_dict(booking), "message": "لم يتم الإلغاء بعد. اعرض رقم الحجز والتفاصيل واطلب موافقة صريحة."}


def tool_confirm_cancellation(args, user_id, current_message):
    if not explicit_confirmation(current_message, allow_cancel=True):
        return {"cancelled": False, "needsUserApproval": True, "message": "أحتاج موافقة صريحة من المستخدم في الرسالة الحالية قبل الإلغاء."}
    with closing(connect()) as db:
        pending = db.execute("SELECT * FROM pending_cancellations WHERE cancellation_id=? AND user_id=?", (args["cancellation_id"], user_id)).fetchone()
        if not pending:
            return {"cancelled": False, "error": "طلب الإلغاء غير موجود أو انتهت صلاحيته."}
        if datetime.fromisoformat(pending["expires_at"]) < datetime.utcnow():
            db.execute("DELETE FROM pending_cancellations WHERE cancellation_id=?", (args["cancellation_id"],)); db.commit()
            return {"cancelled": False, "error": "انتهت صلاحية طلب الإلغاء. أعد المحاولة."}
        db.execute("UPDATE bookings SET status='cancelled' WHERE id=? AND user_id=? AND status='confirmed'", (pending["booking_id"], user_id))
        db.execute("DELETE FROM pending_cancellations WHERE cancellation_id=?", (args["cancellation_id"],))
        db.commit()
        return {"cancelled": True, "bookingId": pending["booking_id"], "message": "تم إلغاء الحجز في قاعدة بيانات SmartPark التجريبية."}


def execute_tool(name, args, user_id, current_message):
    if name in ("prepare_booking", "prepare_cancellation"):
        if explicit_confirmation(current_message) or explicit_confirmation(current_message, allow_cancel=True):
            return {
                "prepared": False,
                "error": "لا يمكن تجهيز طلب جديد برسالة تأكيد فقط. يجب طلب حجز أو إلغاء جديد أولاً."
            }

    if name == "search_parking":
        return tool_search_parking(args)

    if name == "prepare_booking":
        return tool_prepare_booking(args, user_id)

    if name == "confirm_booking":
        return tool_confirm_booking(args, user_id, current_message)

    if name == "list_my_bookings":
        return tool_list_bookings(user_id)

    if name == "prepare_cancellation":
        return tool_prepare_cancellation(args, user_id)

    if name == "confirm_cancellation":
        return tool_confirm_cancellation(args, user_id, current_message)

    return {"error": f"الأداة غير معروفة: {name}"}


def execute_tool(name, args, user_id, current_message):
    if name in ("prepare_booking", "prepare_cancellation"):
        if explicit_confirmation(current_message) or explicit_confirmation(current_message, allow_cancel=True):
            return {
                "prepared": False,
                "error": "لا يمكن تجهيز طلب جديد برسالة تأكيد فقط. يجب طلب حجز أو إلغاء جديد أولاً."
            }

    if name == "search_parking":
        return tool_search_parking(args)

    if name == "prepare_booking":
        return tool_prepare_booking(args, user_id)

    if name == "confirm_booking":
        return tool_confirm_booking(args, user_id, current_message)

    if name == "list_my_bookings":
        return tool_list_bookings(user_id)

    if name == "prepare_cancellation":
        return tool_prepare_cancellation(args, user_id)

    if name == "confirm_cancellation":
        return tool_confirm_cancellation(args, user_id, current_message)

    return {"error": f"الأداة غير معروفة: {name}"}


def execute_tool(name, args, user_id, current_message):
    if name in ("prepare_booking", "prepare_cancellation"):
        if explicit_confirmation(current_message) or explicit_confirmation(current_message, allow_cancel=True):
            return {
                "prepared": False,
                "error": "لا يمكن تجهيز طلب جديد برسالة تأكيد فقط. يجب طلب حجز أو إلغاء جديد أولاً."
            }

    if name == "search_parking":
        return tool_search_parking(args)

    if name == "prepare_booking":
        return tool_prepare_booking(args, user_id)

    if name == "confirm_booking":
        return tool_confirm_booking(args, user_id, current_message)

    if name == "list_my_bookings":
        return tool_list_bookings(user_id)

    if name == "prepare_cancellation":
        return tool_prepare_cancellation(args, user_id)

    if name == "confirm_cancellation":
        return tool_confirm_cancellation(args, user_id, current_message)

    return {"error": f"الأداة غير معروفة: {name}"}


def execute_tool(name, args, user_id, current_message):
    if name in ("prepare_booking", "prepare_cancellation"):
        if explicit_confirmation(current_message) or explicit_confirmation(current_message, allow_cancel=True):
            return {
                "prepared": False,
                "error": "لا يمكن تجهيز طلب جديد برسالة تأكيد فقط. يجب طلب حجز أو إلغاء جديد أولاً."
            }

    if name == "search_parking":
        return tool_search_parking(args)

    if name == "prepare_booking":
        return tool_prepare_booking(args, user_id)

    if name == "confirm_booking":
        return tool_confirm_booking(args, user_id, current_message)

    if name == "list_my_bookings":
        return tool_list_bookings(user_id)

    if name == "prepare_cancellation":
        return tool_prepare_cancellation(args, user_id)

    if name == "confirm_cancellation":
        return tool_confirm_cancellation(args, user_id, current_message)

    return {"error": f"الأداة غير معروفة: {name}"}


def execute_tool(name, args, user_id, current_message):
    if name in ("prepare_booking", "prepare_cancellation"):
        if explicit_confirmation(current_message) or explicit_confirmation(current_message, allow_cancel=True):
            return {
                "prepared": False,
                "error": "لا يمكن تجهيز طلب جديد برسالة تأكيد فقط. يجب طلب حجز أو إلغاء جديد أولاً."
            }

    if name == "search_parking":
        return tool_search_parking(args)

    if name == "prepare_booking":
        return tool_prepare_booking(args, user_id)

    if name == "confirm_booking":
        return tool_confirm_booking(args, user_id, current_message)

    if name == "list_my_bookings":
        return tool_list_bookings(user_id)

    if name == "prepare_cancellation":
        return tool_prepare_cancellation(args, user_id)

    if name == "confirm_cancellation":
        return tool_confirm_cancellation(args, user_id, current_message)

    return {"error": f"الأداة غير معروفة: {name}"}


def execute_tool(name, args, user_id, current_message):
    if name in ("prepare_booking", "prepare_cancellation"):
        if explicit_confirmation(current_message) or explicit_confirmation(current_message, allow_cancel=True):
            return {
                "prepared": False,
                "error": "لا يمكن تجهيز طلب جديد برسالة تأكيد فقط. يجب طلب حجز أو إلغاء جديد أولاً."
            }

    if name == "search_parking":
        return tool_search_parking(args)

    if name == "prepare_booking":
        return tool_prepare_booking(args, user_id)

    if name == "confirm_booking":
        return tool_confirm_booking(args, user_id, current_message)

    if name == "list_my_bookings":
        return tool_list_bookings(user_id)

    if name == "prepare_cancellation":
        return tool_prepare_cancellation(args, user_id)

    if name == "confirm_cancellation":
        return tool_confirm_cancellation(args, user_id, current_message)

    return {"error": f"الأداة غير معروفة: {name}"}





def build_openai_tools():
    return [
        {
            "type": "function",
            "function": {
                "name": tool["name"],
                "description": tool["description"],
                "parameters": tool["parameters"],
                "strict": tool.get("strict", True)
            }
        }
        for tool in TOOLS
    ]


def run_agent(message: str, history: list[dict[str, Any]], user_id: str):
    rejection_messages = {
        "لا",
        "مش موافقة",
        "مش موافق",
        "لا مش موافقة على الحجز متأكدش الحجز",
        "لا تؤكد الحجز",
        "لا تؤكد الإلغاء",
        "no",
        "do not confirm",
        "reject"
    }

    normalized_message = re.sub(r"[.,!?،؟؛]", " ", message.lower())
    normalized_message = " ".join(normalized_message.split())

    if normalized_message in rejection_messages:
        with closing(connect()) as db:
            db.execute(
                "DELETE FROM pending_bookings WHERE user_id=?",
                (user_id,)
            )
            db.execute(
                "DELETE FROM pending_cancellations WHERE user_id=?",
                (user_id,)
            )
            db.commit()

        return {
            "reply": "تم رفض الطلب. لم يتم تنفيذ أي حجز أو إلغاء.",
            "actions": [],
            "conversationId": None,
            "provider": "openrouter",
            "model": OPENAI_MODEL
        }


    if not client:
        raise HTTPException(
            status_code=503,
            detail="OpenAI API is not configured."
        )
    with closing(connect()) as db:
            locations = db.execute(
            "SELECT id, name, name_en FROM locations"
            ).fetchall()

    location_catalog = json.dumps(
        [dict(row) for row in locations],
        ensure_ascii=False
    )


    messages = [
        {
            "role": "system",
            "content": SYSTEM_INSTRUCTIONS + "\nValid parking locations and IDs:\n" + location_catalog
            + f"\nCurrent date: {date.today().isoformat()}"
        }
    ]

    for item in history[-14:]:
        role = item.get("role")
        content = item.get("content")

        if role in ("user", "assistant") and isinstance(content, str):
            messages.append({
                "role": role,
                "content": content[:4000]
            })

    if messages[-1].get("role") != "user" or messages[-1].get("content") != message:
        messages.append({
            "role": "user",
            "content": message
        })

    actions = []
    tools = build_openai_tools()
    prepared_this_turn = False

    for _ in range(6):

        response = client.chat.completions.create(
            model=OPENAI_MODEL,
            messages=messages,
            tools=tools,
            tool_choice="auto",
            parallel_tool_calls=False,
            temperature=0.2,
            max_tokens=1200
        )

        assistant_message = response.choices[0].message

        if not assistant_message.tool_calls:
            return {
                "reply": assistant_message.content or "حاول مرة أخرى.",
                "actions": actions,
                "conversationId": None,
                "provider": "openrouter",
                "model": OPENAI_MODEL
            }

        messages.append(assistant_message)

        for call in assistant_message.tool_calls:

            name = call.function.name

            try:
                args = json.loads(call.function.arguments)

                if prepared_this_turn and name in (
                    "confirm_booking",
                    "confirm_cancellation"
                ):
                    result = {
                        "error": "Wait for user confirmation in a new message."
                    }
                else:
                    result = execute_tool(
                        name, args, user_id, message
                    )

                if name in ("prepare_booking", "prepare_cancellation"):
                    if result.get("prepared"):
                        prepared_this_turn = True

            except Exception:
                result = {
                    "error": "Unable to execute the requested tool safely."
                }

            print("Agent tool:", name)
            print("Tool result:", json.dumps(result, ensure_ascii=False))

            if name == "confirm_booking" and result.get("confirmed"):
                actions.append({
                    "type": "navigate",
                    "page": "bookings",
                    "label": "عرض حجوزاتي"
                })

            if name == "confirm_cancellation" and result.get("cancelled"):
                actions.append({
                    "type": "navigate",
                    "page": "bookings",
                    "label": "عرض حجوزاتي"
                })

            if name == "search_parking" and result.get("locations"):
                actions.append({
                    "type": "navigate",
                    "page": "locations",
                    "label": "استكشف المواقع"
                })

            messages.append({
                "role": "tool",
                "tool_call_id": call.id,
                "content": json.dumps(
                    result, ensure_ascii=False
                )
            })

    return {
        "reply": "تعذر إكمال الطلب. تحقق من حجوزاتك قبل إعادة المحاولة.",
        "actions": actions,
        "conversationId": None,
        "provider": "openrouter",
        "model": OPENAI_MODEL
    }

@app.get("/health")
def health():
    return {
        "status": "ok",
        "provider": "openrouter",
        "model": OPENAI_MODEL,
        "openaiConfigured": bool(client),
        "database": str(DB_PATH.name)
    }

@app.get("/api/locations")
def get_locations():
    with closing(connect()) as db:
        rows = db.execute("SELECT * FROM locations ORDER BY name").fetchall()
        return {"locations": [location_dict(row) for row in rows], "demoData": True}


@app.get("/api/bookings")
def get_bookings():
    with closing(connect()) as db:
        rows = db.execute("SELECT * FROM bookings WHERE user_id=? ORDER BY created_at DESC", (DEMO_USER_ID,)).fetchall()
        return {"bookings": [booking_dict(row) for row in rows]}


@app.post("/api/bookings")
def create_direct_booking(request: DirectBookingRequest):
    # This endpoint is used only by the explicit "Confirm booking" button in the UI.
    args = {"location_id": request.locationId, "floor": request.floor, "slot_id": request.slotId,
            "visit_date": request.date, "start_time": request.time, "duration_hours": request.duration}
    prepared = tool_prepare_booking(args, DEMO_USER_ID)
    if not prepared.get("prepared"):
        raise HTTPException(status_code=400, detail=prepared.get("error", "تعذر تجهيز الحجز."))
    # The user has explicitly clicked the confirmation button in the UI.
    confirmed = tool_confirm_booking({"confirmation_id": prepared["confirmationId"]}, DEMO_USER_ID, "confirm")
    if not confirmed.get("confirmed"):
        raise HTTPException(status_code=400, detail=confirmed.get("error", "تعذر تأكيد الحجز."))
    return confirmed["booking"]


@app.delete("/api/bookings/{booking_id}")
def cancel_direct_booking(booking_id: str):
    # Explicit click on the UI cancel button is treated as the user's confirmation.
    prepared = tool_prepare_cancellation({"booking_id": booking_id}, DEMO_USER_ID)
    if not prepared.get("prepared"):
        raise HTTPException(status_code=404, detail=prepared.get("error", "الحجز غير موجود."))
    result = tool_confirm_cancellation({"cancellation_id": prepared["cancellationId"]}, DEMO_USER_ID, "confirm")
    if not result.get("cancelled"):
        raise HTTPException(status_code=400, detail=result.get("error", "تعذر إلغاء الحجز."))
    return result


@app.post("/api/chat")
def chat(request: ChatRequest):
    user_id = DEMO_USER_ID
    try:
        result = run_agent(request.message.strip(), request.history, user_id)
        result["conversationId"] = request.conversationId
        return result
    except HTTPException:
        raise
    except Exception as exc:
        # Avoid returning provider internals or secrets to the browser.
        raise HTTPException(
            status_code=502,
            detail="Unable to complete the AI request. Check the API configuration and connection."
        ) from exc