"""Account and overview queries used by the administrator dashboard."""

from datetime import UTC, datetime
from pathlib import Path
from uuid import uuid4

from app.config import Settings
from app.db import connect, is_postgres
from app.services.user_features import read_profile


class AdminOperationError(Exception):
    def __init__(self, status_code: int, message: str):
        super().__init__(message)
        self.status_code = status_code


def initialize_ai_answer_setting(connection) -> None:
    connection.execute("""
        CREATE TABLE IF NOT EXISTS app_settings (
            setting_key TEXT PRIMARY KEY,
            setting_value TEXT NOT NULL,
            updated_at TEXT NOT NULL
        )
    """)
    connection.execute(
        "INSERT INTO app_settings(setting_key, setting_value, updated_at) VALUES(?, ?, ?) ON CONFLICT(setting_key) DO NOTHING",
        ("ai_answers_enabled", "true", datetime.now(UTC).isoformat()),
    )
    connection.execute("""CREATE TABLE IF NOT EXISTS legal_tool_rules (
        id TEXT PRIMARY KEY, tool_key TEXT NOT NULL, category TEXT NOT NULL,
        source_title TEXT NOT NULL, source_type TEXT NOT NULL, source_url TEXT NOT NULL,
        publication_date TEXT, effective_from TEXT NOT NULL, effective_until TEXT,
        jurisdiction TEXT NOT NULL DEFAULT 'Sri Lanka', formula TEXT NOT NULL,
        assumptions TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'draft',
        reviewer TEXT, reviewed_at TEXT, dates_confirmed INTEGER NOT NULL DEFAULT 0,
        rule_version TEXT NOT NULL DEFAULT 'v1', created_at TEXT NOT NULL, updated_at TEXT NOT NULL
    )""")
    if is_postgres(connection):
        connection.execute("ALTER TABLE legal_tool_rules ADD COLUMN IF NOT EXISTS rule_version TEXT NOT NULL DEFAULT 'v1'")
    else:
        try:
            connection.execute("ALTER TABLE legal_tool_rules ADD COLUMN rule_version TEXT NOT NULL DEFAULT 'v1'")
        except Exception:
            pass
    connection.execute("""CREATE TABLE IF NOT EXISTS legal_tool_rule_audit (
        id TEXT PRIMARY KEY, rule_id TEXT NOT NULL, action TEXT NOT NULL,
        from_status TEXT, to_status TEXT NOT NULL, actor TEXT NOT NULL,
        details TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL
    )""")
    now = datetime.now(UTC).isoformat()
    connection.executemany("""INSERT INTO legal_tool_rules
        (id,tool_key,category,source_title,source_type,source_url,effective_from,jurisdiction,formula,assumptions,status,reviewer,reviewed_at,created_at,updated_at)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING""", [
        ("official-epf-8-12", "epf", "Employment", "Employees Provident Fund Act No. 15 of 1958", "Act", "https://www.cbsl.gov.lk/sites/default/files/cbslweb_documents/laws/acts/en/epf_act.pdf", "1958-01-01", "Sri Lanka", "Employee 8%; employer 12% of total monthly earnings", "Minimum statutory contribution; exceptions and earnings definition must be checked.", "verified", "Official source record", now, now, now),
        ("official-etf-3", "etf", "Employment", "Employees Trust Fund Board employer FAQ", "Official guidance", "https://etfb.lk/employers-faq/", "1981-03-01", "Sri Lanka", "Employer 3% of total monthly earnings", "Employer-paid contribution; exemptions may apply.", "verified", "Official source record", now, now, now),
    ])

def list_tool_rules(database: Path, tool_key: str | None = None):
    with connect(database) as connection:
        if tool_key: rows = connection.execute("SELECT * FROM legal_tool_rules WHERE tool_key=? ORDER BY effective_from DESC", (tool_key,)).fetchall()
        else: rows = connection.execute("SELECT * FROM legal_tool_rules ORDER BY tool_key,effective_from DESC").fetchall()
    return [dict(row) for row in rows]

def latest_verified_tool_rule(database: Path, tool_key: str, jurisdiction: str = "Sri Lanka", as_of: str | None = None):
    day = as_of or datetime.now(UTC).date().isoformat()
    with connect(database) as connection:
        row = connection.execute("SELECT * FROM legal_tool_rules WHERE tool_key=? AND jurisdiction=? AND status='verified' AND effective_from<=? AND (effective_until IS NULL OR effective_until='' OR effective_until>=?) ORDER BY effective_from DESC, updated_at DESC LIMIT 1", (tool_key, jurisdiction, day, day)).fetchone()
    return dict(row) if row else None

def calculate_verified_tool(database: Path, tool_key: str, inputs: dict, jurisdiction: str = "Sri Lanka", as_of: str | None = None):
    required = {
        "area": ("mode", "to"), "interest": ("amount", "rate", "term"), "rti": ("requestDate", "requestType"),
        "notice": ("noticeDays",), "gratuity": ("startDate", "endDate", "amount"), "leave": ("amount", "days"), "fees": ("amount", "feeType"),
        "epf": ("amount",), "etf": ("amount",),
    }.get(tool_key, ())
    missing = [key for key in required if inputs.get(key) in (None, "")]
    if missing: raise AdminOperationError(400, f"Missing required field(s): {', '.join(missing)}.")
    for key, value in inputs.items():
        if key in {"amount", "rate", "term", "days", "noticeDays", "a", "b", "height", "price", "employees"} and value not in (None, ""):
            try:
                if float(value) < 0: raise AdminOperationError(400, f"{key} cannot be negative.")
            except (TypeError, ValueError) as exc: raise AdminOperationError(400, f"{key} must be a number.") from exc
    if tool_key == "area" and inputs.get("mode") == "dimensions":
        shape = inputs.get("shape", "rectangle"); needed = ("a",) if shape == "circle" else ("a", "b")
        missing_dimensions = [key for key in needed if inputs.get(key) in (None, "")]
        if shape == "trapezoid" and inputs.get("height") in (None, ""): missing_dimensions.append("height")
        if missing_dimensions: raise AdminOperationError(400, f"Missing {shape} dimension(s): {', '.join(missing_dimensions)}.")
    for start_key, end_key in (("startDate", "endDate"), ("fromDate", "toDate")):
        if inputs.get(start_key) and inputs.get(end_key):
            try:
                if datetime.fromisoformat(inputs[start_key]) > datetime.fromisoformat(inputs[end_key]): raise AdminOperationError(400, f"{start_key} must be on or before {end_key}.")
            except ValueError as exc: raise AdminOperationError(400, f"{start_key} and {end_key} must be valid ISO dates.") from exc
    rule = latest_verified_tool_rule(database, tool_key, jurisdiction, as_of)
    prototype = tool_key not in {"epf", "etf"}
    if not rule and not prototype:
        raise AdminOperationError(404, "No verified rule is available for this tool and date.")
    try:
        amount = float(inputs.get("amount", 0))
    except (TypeError, ValueError) as exc:
        raise AdminOperationError(400, "Amount must be a number.") from exc
    if amount < 0:
        raise AdminOperationError(400, "Amount cannot be negative.")
    if tool_key in {"epf", "etf"}:
        start = datetime.fromisoformat(inputs.get("startDate")).date() if inputs.get("startDate") else None
        end = datetime.fromisoformat(inputs.get("endDate")).date() if inputs.get("endDate") else None
        months = ((end.year - start.year) * 12 + end.month - start.month + 1) if start and end else 1
        if months < 1: raise AdminOperationError(400, "To date must be on or after from date.")
        employee = amount * 0.08 * months if tool_key == "epf" else 0
        employer_epf = amount * 0.12 * months if tool_key == "epf" else 0
        employer_etf = amount * 0.03 * months if tool_key == "etf" else amount * 0.03 * months
        return {"tool_key": tool_key, "verification_status": "verified", "rule": rule, "inputs": {"amount": amount, "months": months}, "result": {"employee": round(employee, 2), "employer": round(employer_epf, 2), "employer_epf": round(employer_epf, 2), "employer_etf": round(employer_etf, 2), "total_monthly": round(amount * (0.08 + 0.12 + 0.03), 2), "total_period": round(employee + employer_epf + employer_etf, 2), "net_salary": round(amount - amount * 0.08, 2), "months": months}}
    if tool_key == "area":
        factors = {"sq ft": 1, "sq m": 10.7639104167, "sq yd": 9, "perch": 272.25, "rood": 10890, "acre": 43560, "hectare": 107639.104}
        dimension_factors = {"ft": 1, "m": 10.7639104167, "yd": 9, "inch": 1 / 144, "cm": 0.00107639104167}
        value = amount
        if inputs.get("mode") == "dimensions":
            a, b = float(inputs.get("a") or 0), float(inputs.get("b") or 0); shape = inputs.get("shape", "rectangle")
            height = float(inputs.get("height") or inputs.get("b") or 0)
            value = a * b if shape in {"rectangle", "square"} else (a * height / 2 if shape == "triangle" else 3.141592653589793 * a * a if shape == "circle" else (a + b) * height / 2)
            sqft = value * dimension_factors.get(inputs.get("unit", "ft"), 1)
            formula = {"rectangle": "length × width", "square": "side × side", "triangle": "base × height ÷ 2", "circle": "π × radius²", "trapezoid": "(side a + side b) × height ÷ 2"}.get(shape, "dimensions")
        else:
            source = inputs.get("from", "sq ft"); sqft = value * factors.get(source, 1); formula = "source area × source-unit conversion factor"
        target = inputs.get("to", "sq m"); converted = sqft / factors.get(target, 1)
        acres = int(sqft // factors["acre"]); remainder = sqft - acres * factors["acre"]
        roods = int(remainder // factors["rood"]); remainder -= roods * factors["rood"]
        perches = remainder / factors["perch"]
        price = float(inputs.get("price") or 0)
        return {"tool_key": tool_key, "verification_status": "prototype", "result": {"area": round(converted, 4), "unit": target, "square_feet": round(sqft, 4), "all_units": {u: round(sqft / f, 4) for u, f in factors.items()}, "land_breakdown": {"acres": acres, "roods": roods, "perches": round(perches, 4)}, "estimated_value": round(perches + roods * 40 + acres * 160, 4) * price if price else None, "formula": formula}}
    if tool_key == "interest":
        term = float(inputs.get("term") or 0); unit = inputs.get("termUnit", "years"); years = term / 365 if unit == "days" else term / 12 if unit == "months" else term; interest = amount * float(inputs.get("rate") or 0) * years / 100
        return {"tool_key": tool_key, "verification_status": "prototype", "result": {"interest": round(interest, 2), "total": round(amount + interest, 2), "monthly_interest": round(interest / 12, 2), "term_years": years, "formula": "I = P × R × T ÷ 100"}}
    if tool_key == "rti":
        if not inputs.get("requestDate"): raise AdminOperationError(400, "Request date is required.")
        start = datetime.fromisoformat(inputs["requestDate"]).date(); days = 2 if inputs.get("requestType") == "life" else 14
        if inputs.get("extension"): days += 21
        due = start
        while days:
            due = due.fromordinal(due.toordinal() + 1)
            if due.weekday() < 5: days -= 1
        return {"tool_key": tool_key, "verification_status": "prototype", "result": {"due_date": due.isoformat(), "next_step": "Follow up or appeal under the RTI Act No. 12 of 2016", "legal_basis": "RTI Act No. 12 of 2016; confirm exclusions and holiday treatment with the Commission"}}
    if tool_key == "notice":
        notice_days = int(float(inputs.get("noticeDays") or 0)); end = datetime.fromisoformat(inputs["endDate"]).date() if inputs.get("endDate") else None
        last_day = end.fromordinal(end.toordinal() + notice_days) if end else None
        salary = amount; pay = salary * notice_days / 30 if salary else 0
        return {"tool_key": tool_key, "verification_status": "prototype", "result": {"notice_days": notice_days, "last_working_day": last_day.isoformat() if last_day else None, "pay_in_lieu": round(pay, 2), "rule_applied": "Contract notice period; no general service-length formula"}}
    if tool_key == "gratuity":
        if not inputs.get("startDate") or not inputs.get("endDate"): raise AdminOperationError(400, "Employment dates are required.")
        start = datetime.fromisoformat(inputs["startDate"]).date(); end = datetime.fromisoformat(inputs["endDate"]).date(); years = max(0, end.year - start.year - ((end.month, end.day) < (start.month, start.day))); eligible = int(inputs.get("employees") or 0) >= 15 and years >= 5
        return {"tool_key": tool_key, "verification_status": "prototype", "result": {"completed_years": years, "eligible": eligible, "amount": round(amount * 0.5 * years, 2) if eligible else 0, "formula": "Half a month's last-drawn salary × completed years; eligibility and exceptions require legal review"}}
    if tool_key == "leave":
        divisor = float(inputs.get("divisor") or 30); days = float(inputs.get("days") or 0); daily = amount / divisor
        return {"tool_key": tool_key, "verification_status": "prototype", "result": {"daily_rate": round(daily, 2), "leave_pay": round(daily * days, 2), "formula": f"Monthly salary ÷ {int(divisor)} × leave days"}}
    if tool_key == "fees":
        rate = 0.03 if inputs.get("feeType") == "deed" else 0.01
        return {"tool_key": tool_key, "verification_status": "prototype", "result": {"amount": round(amount * rate, 2), "rate": rate, "formula": "Illustrative rate only; province and instrument schedule must be verified"}}
    raise AdminOperationError(422, "This prototype formula is not yet implemented in the backend.")

def save_tool_rule(database: Path, data: dict):
    allowed = {"draft", "pending_review", "verified", "retired"}
    if data.get("status", "draft") not in allowed: raise AdminOperationError(400, "Invalid rule status.")
    if data.get("status") == "verified" and (not data.get("dates_confirmed") or not data.get("reviewer") or not data.get("reviewed_at") or not data.get("source_url") or not data.get("formula")):
        raise AdminOperationError(400, "Verified rules require confirmed dates, reviewer, review date, official source URL, and formula.")
    try:
        start = datetime.fromisoformat(str(data["effective_from"]))
        end = datetime.fromisoformat(str(data["effective_until"])) if data.get("effective_until") else None
        publication = datetime.fromisoformat(str(data["publication_date"])) if data.get("publication_date") else None
    except (KeyError, TypeError, ValueError) as exc:
        raise AdminOperationError(400, "Dates must use YYYY-MM-DD format.") from exc
    if end and end < start:
        raise AdminOperationError(400, "Effective until must be on or after effective from.")
    if publication and publication > start:
        raise AdminOperationError(400, "Publication date cannot be later than the effective date.")
    now = datetime.now(UTC).isoformat(); rule_id = data.get("id") or str(uuid4())
    fields = (rule_id, data["tool_key"], data["category"], data["source_title"], data["source_type"], data["source_url"], data.get("publication_date"), data["effective_from"], data.get("effective_until"), data.get("jurisdiction", "Sri Lanka"), data["formula"], data.get("assumptions", ""), data.get("status", "draft"), data.get("reviewer"), data.get("reviewed_at"), 1 if data.get("dates_confirmed") else 0, data.get("rule_version", "v1"), now, now)
    with connect(database) as connection:
        existing = connection.execute("SELECT status FROM legal_tool_rules WHERE id=?", (rule_id,)).fetchone()
        if data.get("status") == "verified" and (not existing or existing["status"] != "verified"):
            raise AdminOperationError(409, "Rules must be submitted for review and verified through the verification action.")
        if existing and existing["status"] == "retired" and data.get("status") != "retired":
            raise AdminOperationError(409, "Retired rules cannot be reopened.")
        conflict = connection.execute("SELECT id, status, rule_version, formula FROM legal_tool_rules WHERE id<>? AND tool_key=? AND jurisdiction=? AND status<>'retired' AND effective_from<=COALESCE(?, '9999-12-31') AND (effective_until IS NULL OR effective_until='' OR effective_until>=?)", (rule_id, data["tool_key"], data.get("jurisdiction", "Sri Lanka"), data.get("effective_until"), data["effective_from"])).fetchone()
        if conflict:
            if conflict["rule_version"] == data.get("rule_version", "v1"):
                raise AdminOperationError(409, "This rule version already exists for the tool and jurisdiction.")
            if conflict["formula"] != data["formula"]:
                raise AdminOperationError(409, "Conflicting formulas cannot share an overlapping effective period.")
            raise AdminOperationError(409, "This rule overlaps another active rule for the same tool and jurisdiction.")
        connection.execute("ALTER TABLE legal_tool_rules ADD COLUMN dates_confirmed INTEGER NOT NULL DEFAULT 0") if "dates_confirmed" not in {r["name"] for r in connection.execute("PRAGMA table_info(legal_tool_rules)")} else None
        connection.execute("""INSERT INTO legal_tool_rules(id,tool_key,category,source_title,source_type,source_url,publication_date,effective_from,effective_until,jurisdiction,formula,assumptions,status,reviewer,reviewed_at,dates_confirmed,rule_version,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET tool_key=excluded.tool_key,category=excluded.category,source_title=excluded.source_title,source_type=excluded.source_type,source_url=excluded.source_url,publication_date=excluded.publication_date,effective_from=excluded.effective_from,effective_until=excluded.effective_until,jurisdiction=excluded.jurisdiction,formula=excluded.formula,assumptions=excluded.assumptions,status=excluded.status,reviewer=excluded.reviewer,reviewed_at=excluded.reviewed_at,dates_confirmed=excluded.dates_confirmed,rule_version=excluded.rule_version,updated_at=excluded.updated_at""", fields)
        if not existing or existing["status"] != fields[12]:
            connection.execute("INSERT INTO legal_tool_rule_audit(id,rule_id,action,from_status,to_status,actor,details,created_at) VALUES(?,?,?,?,?,?,?,?)", (str(uuid4()), rule_id, "saved", existing["status"] if existing else None, fields[12], data.get("reviewer") or "admin", "Rule created or edited", now))
    return {"id": rule_id, "status": fields[12]}

def transition_tool_rule(database: Path, rule_id: str, action: str, actor: str, details: str = ""):
    targets = {"submit_review": ("draft", "pending_review"), "verify": ("pending_review", "verified"), "retire": ("verified", "retired")}
    if action not in targets: raise AdminOperationError(400, "Invalid rule workflow action.")
    with connect(database) as connection:
        row = connection.execute("SELECT * FROM legal_tool_rules WHERE id=?", (rule_id,)).fetchone()
        if not row: raise AdminOperationError(404, "Rule not found.")
        source, target = targets[action]
        if row["status"] != source: raise AdminOperationError(409, f"Cannot {action.replace('_', ' ')} a {row['status']} rule.")
        if action == "verify":
            if not row["dates_confirmed"] or not row["reviewer"] or not row["reviewed_at"] or not row["source_url"] or not row["formula"]: raise AdminOperationError(400, "Verified rules require confirmed dates, reviewer, review date, source URL, and formula.")
            conflict = connection.execute("SELECT 1 FROM legal_tool_rules WHERE id<>? AND tool_key=? AND jurisdiction=? AND status='verified' AND effective_from<=COALESCE(?, '9999-12-31') AND (effective_until IS NULL OR effective_until>=?)", (rule_id, row["tool_key"], row["jurisdiction"], row["effective_until"], row["effective_from"])).fetchone()
            if conflict: raise AdminOperationError(409, "This verified rule overlaps an existing verified rule.")
        now = datetime.now(UTC).isoformat()
        connection.execute("UPDATE legal_tool_rules SET status=?, updated_at=? WHERE id=?", (target, now, rule_id))
        connection.execute("INSERT INTO legal_tool_rule_audit(id,rule_id,action,from_status,to_status,actor,details,created_at) VALUES(?,?,?,?,?,?,?,?)", (str(uuid4()), rule_id, action, source, target, actor, details, now))
    return {"id": rule_id, "status": target}

def tool_rule_audit(database: Path, rule_id: str):
    with connect(database) as connection:
        return [dict(row) for row in connection.execute("SELECT * FROM legal_tool_rule_audit WHERE rule_id=? ORDER BY created_at DESC", (rule_id,)).fetchall()]


def get_ai_answers_enabled(database: Path) -> bool:
    with connect(database) as connection:
        row = connection.execute("SELECT setting_value FROM app_settings WHERE setting_key = ?", ("ai_answers_enabled",)).fetchone()
    return not row or str(row[0]).lower() == "true"


def set_ai_answers_enabled(database: Path, enabled: bool) -> bool:
    with connect(database) as connection:
        connection.execute(
            "INSERT INTO app_settings(setting_key, setting_value, updated_at) VALUES(?, ?, ?) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value, updated_at=excluded.updated_at",
            ("ai_answers_enabled", "true" if enabled else "false", datetime.now(UTC).isoformat()),
        )
    return enabled

def get_focus_mode_enabled(database: Path) -> bool:
    with connect(database) as connection:
        row = connection.execute("SELECT setting_value FROM app_settings WHERE setting_key='focus_mode_enabled'").fetchone()
    return not row or row["setting_value"] == "true"

def set_focus_mode_enabled(database: Path, enabled: bool) -> bool:
    with connect(database) as connection:
        connection.execute("INSERT INTO app_settings(setting_key,setting_value,updated_at) VALUES('focus_mode_enabled',?,?) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value,updated_at=excluded.updated_at", ("true" if enabled else "false", datetime.now(UTC).isoformat()))
    return enabled


def get_overview(database: Path) -> dict:
    with connect(database) as connection:
        def count(sql):
            row = connection.execute(sql).fetchone()
            return int(row[0] or 0) if row else 0

        def safe_count(sql):
            try:
                return count(sql)
            except Exception:
                return 0

        return {
            "documents": count("SELECT COUNT(*) FROM document_records"),
            "documents_verified": count("SELECT COUNT(*) FROM document_metadata WHERE status = 'verified'"),
            "documents_in_review": count("SELECT COUNT(*) FROM document_metadata WHERE status = 'in_review'"),
            "sections": count("SELECT COUNT(*) FROM legal_chunks"),
            "sections_verified": count("SELECT COUNT(*) FROM section_reviews WHERE status = 'verified'"),
            "source_files": count("SELECT COUNT(*) FROM document_assets"),
            "relationships": count("SELECT COUNT(*) FROM legal_relationships"),
            "users": count("SELECT COUNT(*) FROM user_accounts"),
            "users_active": count("SELECT COUNT(*) FROM user_accounts WHERE status = 'active'"),
            "users_suspended": count("SELECT COUNT(*) FROM user_accounts WHERE status = 'suspended'"),
            "administrators": count("SELECT COUNT(*) FROM user_accounts WHERE role = 'admin' AND status = 'active'"),
            "blog_total": safe_count("SELECT COUNT(*) FROM editorial_posts WHERE kind = 'blog'"),
            "blog_pending": safe_count("SELECT COUNT(*) FROM editorial_posts WHERE kind = 'blog' AND status = 'pending'"),
            "blog_published": safe_count("SELECT COUNT(*) FROM editorial_posts WHERE kind = 'blog' AND status = 'published'"),
            "news_total": safe_count("SELECT COUNT(*) FROM editorial_posts WHERE kind = 'news'"),
            "news_published": safe_count("SELECT COUNT(*) FROM editorial_posts WHERE kind = 'news' AND status = 'published'"),
            "news_scheduled": safe_count("SELECT COUNT(*) FROM editorial_posts WHERE kind = 'news' AND status = 'scheduled'"),
            "contact_total": safe_count("SELECT COUNT(*) FROM contact_messages"),
            "contact_new": safe_count("SELECT COUNT(*) FROM contact_messages WHERE status = 'new'"),
            "tool_rules_total": safe_count("SELECT COUNT(*) FROM legal_tool_rules"),
            "tool_rules_verified": safe_count("SELECT COUNT(*) FROM legal_tool_rules WHERE status = 'verified'"),
            "tool_rules_pending": safe_count("SELECT COUNT(*) FROM legal_tool_rules WHERE status = 'pending_review'"),
        }


def list_accounts(database: Path) -> list[dict]:
    with connect(database) as connection:
        rows = connection.execute("""SELECT u.id, u.username, u.display_name, u.email, u.role, u.status, u.created_at, u.last_login,
                p.profile_picture, p.profile_photo_key, p.district, p.public_author
            FROM user_accounts u
            LEFT JOIN user_profiles p ON p.user_id = u.id
            ORDER BY u.created_at DESC""").fetchall()
    accounts = []
    for row in rows:
        item = dict(row)
        photo_key = item.pop("profile_photo_key", None)
        if photo_key:
            item["profile_picture"] = f"/api/profile-photos/{item['id']}"
        item["public_author"] = item.get("public_author") == "true"
        item["district"] = item.get("district") or ""
        accounts.append(item)
    return accounts


def read_account_profile(database: Path, account_id: str) -> dict:
    """Return account summary merged with full user profile details for admin inspection."""
    with connect(database) as connection:
        row = connection.execute(
            """SELECT id, username, display_name, email, role, status, created_at, last_login, username_changed_at
               FROM user_accounts WHERE id = ?""",
            (account_id,),
        ).fetchone()
    if not row:
        raise AdminOperationError(404, "Account not found.")
    account = dict(row)
    profile = read_profile(database, account_id)
    return {**profile, **account}


def _record_action(connection, actor: str, target: str, action: str, details: str = "") -> None:
    connection.execute("""INSERT INTO user_admin_audit (id, actor_username, target_username, action, details, created_at)
        VALUES (?, ?, ?, ?, ?, ?)""", (str(uuid4()), actor, target, action, details, datetime.now(UTC).isoformat()))


def update_account(database: Path, account_id: str, actor: dict, role: str | None, status: str | None) -> dict:
    if role is None and status is None:
        raise AdminOperationError(400, "Choose a role or account status to update.")
    with connect(database) as connection:
        connection.execute("BEGIN IMMEDIATE")
        target = connection.execute("SELECT id, username, role, status FROM user_accounts WHERE id = ?", (account_id,)).fetchone()
        if not target:
            raise AdminOperationError(404, "Account not found.")
        if actor["id"] == account_id and (status == "suspended" or role == "user"):
            raise AdminOperationError(400, "You cannot suspend or remove your own administrator access.")
        next_role, next_status = role or target["role"], status or target["status"]
        if target["role"] == "admin" and target["status"] == "active" and (next_role != "admin" or next_status != "active"):
            active_admins = connection.execute("SELECT COUNT(*) FROM user_accounts WHERE role = 'admin' AND status = 'active'").fetchone()[0]
            if active_admins <= 1:
                raise AdminOperationError(400, "At least one active administrator must remain.")
        connection.execute("UPDATE user_accounts SET role = ?, status = ?, updated_at = ? WHERE id = ?",
                           (next_role, next_status, datetime.now(UTC).isoformat(), account_id))
        _record_action(connection, actor["username"], target["username"], "account_updated", f"role={next_role}; status={next_status}")
    return {"id": account_id, "role": next_role, "status": next_status}


def delete_account(database: Path, account_id: str, actor: dict) -> dict:
    with connect(database) as connection:
        connection.execute("BEGIN IMMEDIATE")
        target = connection.execute("SELECT id, username, role, status FROM user_accounts WHERE id = ?", (account_id,)).fetchone()
        if not target:
            raise AdminOperationError(404, "Account not found.")
        if actor["id"] == account_id:
            raise AdminOperationError(400, "You cannot delete your own account.")
        if target["role"] == "admin" and target["status"] == "active":
            active_admins = connection.execute("SELECT COUNT(*) FROM user_accounts WHERE role = 'admin' AND status = 'active'").fetchone()[0]
            if active_admins <= 1:
                raise AdminOperationError(400, "At least one active administrator must remain.")
        _record_action(connection, actor["username"], target["username"], "account_deleted")
        connection.execute("DELETE FROM user_accounts WHERE id = ?", (account_id,))
    return {"status": "deleted"}


def get_library_status(settings: Settings) -> dict:
    with connect(settings.legal_ai_database) as connection:
        scalar = lambda sql: connection.execute(sql).fetchone()[0]
        if is_postgres(connection):
            table_exists = lambda name: connection.execute("SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name=?", (name,)).fetchone()
        else:
            table_exists = lambda name: connection.execute("SELECT 1 FROM sqlite_master WHERE name=?", (name,)).fetchone()
        has_archive = table_exists("archived_metadata")
        has_collections = table_exists("collection_files")
        archived_pending = 0
        if has_archive:
            archived_pending = scalar("SELECT COUNT(*) FROM archived_metadata a WHERE NOT EXISTS (SELECT 1 FROM collection_files cf WHERE cf.origin_path=a.source_file OR cf.origin_path='step 001 pdf folder/' || a.source_file)") if has_collections else scalar("SELECT COUNT(*) FROM archived_metadata")
        return {
            "publication_policy": {"mode": settings.environment, "require_source_details": settings.environment == "production", "require_edition": settings.environment == "production"},
            "documents": scalar("SELECT COUNT(*) FROM document_records"),
            "sections": scalar("SELECT COUNT(*) FROM legal_chunks"),
            "dated_editions": scalar("SELECT COUNT(*) FROM document_versions"),
            "original_files": scalar("SELECT COUNT(*) FROM document_assets"),
            "embeddings": scalar("SELECT COUNT(*) FROM legal_embeddings"),
            "archived_inventory": archived_pending,
            "collection_files": scalar("SELECT COUNT(*) FROM collection_files") if has_collections else 0,
        }


def list_topics(database: Path) -> list[dict]:
    with connect(database) as connection:
        return [dict(row) for row in connection.execute("SELECT * FROM legal_topics ORDER BY name")]
