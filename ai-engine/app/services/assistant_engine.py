"""GramVikas AI business assistant.

A retrieval-based assistant: it matches the user's question to an intent,
queries the live MongoDB database, and answers with real numbers.
This is intentionally NOT a generative LLM - every answer is grounded in
actual data, so nothing can be hallucinated. (A hosted-LLM upgrade path can
be added later behind the same interface.)
"""
import re
from datetime import datetime, timedelta

from bson import ObjectId

from app.services.db import get_db

MONTHS = ["January", "February", "March", "April", "May", "June",
          "July", "August", "September", "October", "November", "December"]


def _oid(v):
    try:
        return ObjectId(v)
    except Exception:
        return None


def _money(n):
    return f"Rs {n:,.0f}"


# ---------------------------------------------------------------- intents

INTENTS = [
    ("revenue", r"\b(revenue|sales|income|turnover|how much.*made)\b"),
    ("low_stock", r"\b(low (on )?stock|shortage|short of|running out|below minimum|stock alert|need.*(buy|procure|order))\b"),
    ("stock_level", r"\b(stock|inventory|material level)\b"),
    ("active_orders", r"\b(active|pending|current|open) orders?\b"),
    ("order_status", r"\b(status of|track|where is).*(order)|order status\b"),
    ("order_count", r"\bhow many orders\b|\btotal orders\b|\border count\b"),
    ("my_orders", r"\bmy orders?\b|\bmy purchases\b"),
    ("top_artisan", r"\b(best|top|fastest|most productive)\b.*\bartisans?\b|\bwho is the best\b"),
    ("artisans", r"\b(artisans?|workers?|weavers?|potters?)\b.*\b(count|how many|total|list|available)\b|\bhow many artisans\b"),
    ("late_tasks", r"\b(late|delayed|overdue|behind)\b.*\b(tasks?|production|schedule)\b|\bbehind schedule\b"),
    ("production_progress", r"\b(production|progress|how many made|completed)\b"),
    ("payments_pending", r"\b(payment|wage|payout)s?\b.*\b(pending|unpaid|outstanding)\b|\b(pending|unpaid|outstanding)\b.*\b(payment|wage|payout)s?\b|\bwho needs to be paid\b"),
    ("attendance_today", r"\b(attendance|present|absent|who came)\b.*\b(today|yesterday)\b|\battendance today\b"),
    ("who_absent", r"\bwho (is|are|was) (absent|present|on leave|missing)\b|\b(absent|present)( list| today|s)\b|\bwho (didn'?t|did not) come\b"),
    ("products", r"\b(products?|catalog|what do (you|we) (make|sell)|marketplace)\b"),
    ("deadline", r"\b(deadline|due date|when.*deliver|delivery)\b"),
    ("quality", r"\b(quality|defect|rejected|inspection)\b"),
    ("cluster_info", r"clusters?\b|villages?\b|districts?\b|industr(y|ies)\b|categor(y|ies)\b|specializ|manufacturing unit"),
    ("help", r"\b(help|what can you do|commands|options)\b"),
    ("greeting", r"^(hi|hello|hey|good (morning|afternoon|evening)|vanakkam)\b"),
]


def detect_intent(question: str):
    q = question.lower().strip()
    for name, pattern in INTENTS:
        if re.search(pattern, q):
            return name
    return "unknown"


# ---------------------------------------------------------------- handlers

def cluster_scope(ctx, filter_doc):
    """Restrict queries to the caller's cluster (data isolation)."""
    cluster_id = ctx.get("cluster_id")
    if ctx.get("role") in ("super_admin", "customer") or not cluster_id:
        return filter_doc
    return {**filter_doc, "clusterId": _oid(cluster_id)}


def h_revenue(ctx, db):
    pipeline = [{"$group": {"_id": None, "total": {"$sum": "$totalAmount"}, "n": {"$sum": 1}}}]
    match = cluster_scope(ctx, {})
    if match:
        pipeline.insert(0, {"$match": match})
    row = next(db.orders.aggregate(pipeline), None)
    if not row or not row["n"]:
        return "No orders recorded yet, so there is no revenue to report."
    return (f"Total revenue from {row['n']} orders is {_money(row['total'])}. "
            f"This is actual order value from the database, including orders still in production.")


def h_low_stock(ctx, db):
    materials = list(db.materials.find(cluster_scope(ctx, {})))
    low = [m for m in materials if m.get("currentStock", 0) <= m.get("minimumStock", 0)]
    if not low:
        return "All materials are currently at or above their minimum stock levels."
    lines = [f"- {m['name']}: {m['currentStock']} {m.get('unit','')} left (minimum {m.get('minimumStock')})" for m in low]
    return ("The following materials are at or below minimum stock and need procurement:\n"
            + "\n".join(lines) + "\nYou can raise a purchase order from the Procurement module.")


def h_stock_level(ctx, db):
    materials = list(db.materials.find(cluster_scope(ctx, {})))
    if not materials:
        return "No materials are registered in inventory yet."
    lines = [f"- {m['name']}: {m['currentStock']} {m.get('unit','')} (minimum {m.get('minimumStock')})" for m in materials]
    return "Current inventory levels:\n" + "\n".join(lines)


def h_active_orders(ctx, db):
    match = cluster_scope(ctx, {"status": {"$in": ["pending", "approved", "production", "quality_check", "ready", "dispatched"]}})
    if ctx.get("role") == "customer":
        match = {"customerId": _oid(ctx.get("user_id") or ""), "status": {"$in": ["pending", "approved", "production", "quality_check", "ready", "dispatched"]}}
    orders = list(db.orders.find(match))
    if not orders:
        return "There are no active orders right now."
    by_status = {}
    for o in orders:
        by_status[o["status"]] = by_status.get(o["status"], 0) + 1
    detail = ", ".join(f"{s.replace('_',' ')}: {n}" for s, n in sorted(by_status.items()))
    total_value = sum(o.get("totalAmount", 0) for o in orders)
    return f"There are {len(orders)} active orders worth {_money(total_value)} ({detail})."


def h_order_status(ctx, db):
    match = cluster_scope(ctx, {})
    if ctx.get("role") == "customer":
        match = {"customerId": _oid(ctx.get("user_id") or "")}
    orders = list(db.orders.find(match).sort("createdAt", -1).limit(3))
    if not orders:
        return "I could not find any orders to report on."
    lines = []
    for o in orders:
        qty = sum(i.get("quantity", 0) for i in o.get("items", []))
        items = ", ".join(i.get("productName", "item") for i in o.get("items", []))
        dl = o.get("deadline")
        dl_txt = dl.strftime("%d %b %Y") if dl else "no deadline"
        lines.append(f"- {items} (qty {qty}): status '{o['status'].replace('_',' ')}', value {_money(o.get('totalAmount',0))}, deadline {dl_txt}")
    return "Most recent orders:\n" + "\n".join(lines)


def h_order_count(ctx, db):
    match = cluster_scope(ctx, {})
    if ctx.get("role") == "customer":
        match = {"customerId": _oid(ctx.get("user_id") or "")}
    n = db.orders.count_documents(match)
    return f"There are {n} orders in total in the system (all statuses included)."


def h_my_orders(ctx, db):
    uid = _oid(ctx.get("user_id") or "")
    if not uid:
        return "I could not identify your account to look up your orders."
    orders = list(db.orders.find({"customerId": uid}).sort("createdAt", -1).limit(5))
    if not orders:
        return "You have not placed any orders yet. Browse the Marketplace to place your first order."
    lines = []
    for o in orders:
        items = ", ".join(i.get("productName", "item") for i in o.get("items", []))
        lines.append(f"- {items}: {o['status'].replace('_',' ')}")
    return "Your recent orders:\n" + "\n".join(lines)


def h_artisans(ctx, db):
    artisans = list(db.artisans.find(cluster_scope(ctx, {"isActive": {"$ne": False}})))
    if not artisans:
        return "There are no active artisans registered."
    skills = {}
    for a in artisans:
        for s in a.get("skills", []):
            skills[s] = skills.get(s, 0) + 1
    top = ", ".join(f"{k.replace('_',' ')}: {v}" for k, v in sorted(skills.items(), key=lambda x: -x[1])[:4])
    piece = sum(1 for a in artisans if a.get("wageType") == "piece_rate")
    return (f"There are {len(artisans)} active artisans. Skill coverage: {top}. "
            f"{piece} are on piece-rate wages, {len(artisans) - piece} on daily wages.")


def h_top_artisan(ctx, db):
    pipeline = [
        {"$match": cluster_scope(ctx, {"completedQuantity": {"$gt": 0}})},
        {"$group": {"_id": "$artisanId", "completed": {"$sum": "$completedQuantity"}, "tasks": {"$sum": 1}}},
        {"$sort": {"completed": -1}},
        {"$limit": 3},
    ]
    rows = list(db.productiontasks.aggregate(pipeline))
    if not rows:
        return "No completed production quantities are recorded yet, so I cannot rank artisans."
    ranked = []
    for r in rows:
        a = db.artisans.find_one({"_id": r["_id"]})
        if a:
            ranked.append(f"{a['name']} ({r['completed']} units across {r['tasks']} tasks)")
    return "Top artisans by completed units: " + "; ".join(ranked) + "."


def h_late_tasks(ctx, db):
    tasks = list(db.productiontasks.find(cluster_scope(ctx, {
        "status": {"$in": ["assigned", "in_progress"]},
        "deadline": {"$lt": datetime.utcnow()},
    })))
    if not tasks:
        return "No production tasks are currently overdue."
    names = []
    for t in tasks[:5]:
        a = db.artisans.find_one({"_id": t.get("artisanId")})
        names.append(f"{a['name'] if a else 'unknown'} ({t['completedQuantity']}/{t['assignedQuantity']} done)")
    return (f"{len(tasks)} task(s) are past their deadline: " + "; ".join(names) +
            ". Consider reassigning or updating the production plan.")


def h_production_progress(ctx, db):
    plans = list(db.productionplans.find(cluster_scope(ctx, {"status": "in_progress"}))
                 .sort("deadline", 1))
    if not plans:
        return "There are no production plans currently in progress."
    lines = []
    for p in plans:
        pct = round(100 * p.get("completedQuantity", 0) / max(1, p.get("plannedQuantity", 1)))
        dl = p.get("deadline")
        days_left = (dl - datetime.utcnow()).days if dl else None
        dl_txt = f", {days_left} day(s) left" if days_left is not None and days_left >= 0 else ", OVERDUE" if dl else ""
        lines.append(f"- Plan for {p.get('plannedQuantity')} units: {p.get('completedQuantity', 0)} completed ({pct}%){dl_txt}")
    return "Production progress:\n" + "\n".join(lines)


def h_payments_pending(ctx, db):
    payments = list(db.payments.find(cluster_scope(ctx, {"status": {"$ne": "paid"}})))
    if not payments:
        return "All artisan payments are settled. Nothing is pending."
    total = sum(p.get("pendingBalance", p.get("netPayable", 0)) for p in payments)
    names = []
    for p in payments[:5]:
        a = db.artisans.find_one({"_id": p.get("artisanId")})
        per = p.get("period", {})
        names.append(f"{a['name'] if a else 'unknown'} ({MONTHS[per.get('month', 1) - 1]} {per.get('year')})")
    return (f"{len(payments)} payment(s) are pending, totalling {_money(total)}: " +
            "; ".join(names) + ". You can settle them from the Payments module.")


def _latest_attendance(ctx, db):
    """Find the most recent date with attendance records (today if marked, else the last marked day)."""
    scope = cluster_scope(ctx, {}) or {}
    last = db.attendances.find_one(scope, sort=[("date", -1)])
    if not last:
        return None, []
    day = last["date"]
    day_start = day.replace(hour=0, minute=0, second=0, microsecond=0)
    day_end = day_start + timedelta(days=1)
    recs = list(db.attendances.find({**scope, "date": {"$gte": day_start, "$lt": day_end}}))
    return day, recs


def h_attendance_today(ctx, db):
    day, recs = _latest_attendance(ctx, db)
    if not recs:
        return "Attendance has not been marked yet. Supervisors can mark it in the Attendance module."
    present = [r for r in recs if r["status"] == "present"]
    absent = [r for r in recs if r["status"] == "absent"]
    other = len(recs) - len(present) - len(absent)
    when = "today" if day.date() == datetime.utcnow().date() else f"on {day.strftime('%d %b %Y')} (the last marked day)"
    absent_names = []
    for r in absent:
        a = db.artisans.find_one({"_id": r.get("artisanId")})
        if a:
            absent_names.append(a["name"])
    txt = (f"Attendance {when}: {len(present)} present, {len(absent)} absent, {other} half-day/leave.")
    if absent_names:
        txt += " Absent: " + ", ".join(absent_names) + "."
    return txt


def h_who_absent(ctx, db):
    day, recs = _latest_attendance(ctx, db)
    if not recs:
        return "Attendance has not been marked yet, so I cannot say who is absent. Supervisors can mark it in the Attendance module."
    when = "today" if day.date() == datetime.utcnow().date() else f"on {day.strftime('%d %b %Y')} (the last marked day)"
    absent, present, others = [], [], []
    for r in recs:
        a = db.artisans.find_one({"_id": r.get("artisanId")})
        name = a["name"] if a else "unknown"
        if r["status"] == "absent":
            absent.append(name)
        elif r["status"] == "present":
            present.append(name)
        else:
            others.append(f"{name} ({r['status'].replace('_', ' ')})")
    if not absent:
        return f"Nobody is marked absent {when}. {len(present)} artisans are present."
    txt = f"Absent {when}: " + ", ".join(absent) + "."
    if present:
        txt += f" Present: {len(present)} ({', '.join(present)})."
    if others:
        txt += " Others: " + "; ".join(others) + "."
    return txt


def h_products(ctx, db):
    products = list(db.products.find({"isActive": {"$ne": False}}))
    if not products:
        return "No products are listed in the catalog yet."
    lines = [f"- {p['name']} ({p.get('category','')}): Rs {p.get('unitPrice',0)}/unit, min order {p.get('minOrderQty',1)}, lead time {p.get('leadTimeDays','?')} days" for p in products]
    return "Product catalog:\n" + "\n".join(lines)


def h_deadline(ctx, db):
    match = cluster_scope(ctx, {"status": {"$in": ["production", "approved", "quality_check"]}})
    if ctx.get("role") == "customer":
        match = {"customerId": _oid(ctx.get("user_id") or ""), "status": {"$in": ["production", "approved", "quality_check", "dispatched"]}}
    orders = list(db.orders.find(match).sort("deadline", 1).limit(3))
    if not orders:
        return "No orders are currently awaiting delivery."
    lines = []
    for o in orders:
        dl = o.get("deadline")
        if not dl:
            continue
        days = (dl - datetime.utcnow()).days
        items = ", ".join(i.get("productName", "item") for i in o.get("items", []))
        lines.append(f"- {items}: due {dl.strftime('%d %b %Y')} ({'overdue by ' + str(-days) + 'd' if days < 0 else str(days) + ' days left'})")
    return "Upcoming delivery deadlines:\n" + "\n".join(lines) if lines else "No deadlines are set on current orders."


def h_quality(ctx, db):
    inspections = list(db.qualityinspections.find(cluster_scope(ctx, {})).sort("createdAt", -1).limit(10))
    if not inspections:
        return "No quality inspections have been recorded yet."
    insp = sum(i.get("inspectedQuantity", 0) for i in inspections)
    appr = sum(i.get("approvedQuantity", 0) for i in inspections)
    rate = round(100 * appr / max(1, insp))
    defects = {}
    for i in inspections:
        for d in i.get("defects", []):
            defects[d.get("category", "other")] = defects.get(d.get("category", "other"), 0) + d.get("count", 0)
    top = ", ".join(f"{k}: {v}" for k, v in sorted(defects.items(), key=lambda x: -x[1])[:3]) or "none recorded"
    return (f"Across the last {len(inspections)} inspections: {insp} units inspected, {appr} approved "
            f"(pass rate {rate}%). Most common defects: {top}.")


def h_cluster_info(ctx, db):
    clusters = list(db.clusters.find({"isActive": {"$ne": False}}))
    if not clusters:
        return "No clusters are registered yet."
    lines = []
    for c in clusters:
        loc = c.get("location", {})
        specs = ", ".join(c.get("specialization", []))
        lines.append(
            f"- {c['name']} ({c.get('code','')}) — {loc.get('village','')}, {loc.get('district','')}, "
            f"{loc.get('state','')}. Categories: {specs or 'not specified'}."
        )
    return f"There are {len(clusters)} registered artisan clusters:\n" + "\n".join(lines)


def h_help(ctx, db):
    return ("I can answer questions about your live ERP data, for example:\n"
            "- \"How many active orders do we have?\"\n"
            "- \"Which materials are low on stock?\"\n"
            "- \"Who are the top artisans?\"\n"
            "- \"What is our revenue so far?\"\n"
            "- \"Any delayed production tasks?\"\n"
            "- \"Which payments are pending?\"\n"
            "- \"What is the production progress?\"\n"
            "- \"When is the next delivery due?\"\n"
            "- \"How was attendance today?\"\n"
            "- \"Who is absent?\"\n"
            "- \"What is the quality pass rate?\"\n"
            "Every answer I give is computed from the actual database - I do not invent numbers.")


def h_greeting(ctx, db):
    return ("Hello. I am the GramVikas AI business assistant. I answer questions using your live "
            "ERP data - orders, inventory, artisans, production, payments and quality. "
            "Ask me something like \"what is low on stock?\" or type \"help\" for examples.")


HANDLERS = {
    "revenue": h_revenue,
    "low_stock": h_low_stock,
    "stock_level": h_stock_level,
    "active_orders": h_active_orders,
    "order_status": h_order_status,
    "order_count": h_order_count,
    "my_orders": h_my_orders,
    "artisans": h_artisans,
    "top_artisan": h_top_artisan,
    "late_tasks": h_late_tasks,
    "production_progress": h_production_progress,
    "payments_pending": h_payments_pending,
    "attendance_today": h_attendance_today,
    "who_absent": h_who_absent,
    "products": h_products,
    "deadline": h_deadline,
    "quality": h_quality,
    "help": h_help,
    "cluster_info": h_cluster_info,
    "greeting": h_greeting,
}

FALLBACK = (
    "I did not recognise that question. I am a data-grounded assistant - I can report on orders, "
    "inventory and shortages, artisan performance, production progress, payments, attendance, "
    "quality and delivery deadlines. Type \"help\" to see examples."
)


def answer(question: str, ctx: dict) -> dict:
    intent = detect_intent(question)
    handler = HANDLERS.get(intent)
    try:
        db = get_db()
        text = handler(ctx, db) if handler else FALLBACK
    except Exception as e:  # DB unreachable etc.
        text = f"I could not reach the database to answer that: {e}"
    return {
        "answer": text,
        "intent": intent,
        "grounded_in": "live_database",
        "engine": "rule_based_retrieval",
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }
