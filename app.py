from datetime import datetime
from functools import wraps
from threading import Lock

from flask import Flask, jsonify, redirect, request, send_from_directory, session
from werkzeug.security import check_password_hash, generate_password_hash

app = Flask(__name__)
app.secret_key = "alumni-nexus-dev-secret"

store_lock = Lock()

users = {
    "owner": {
        "password_hash": generate_password_hash("owner123"),
        "role": "owner",
        "display_name": "Platform Owner",
    },
    "user": {
        "password_hash": generate_password_hash("user123"),
        "role": "user",
        "display_name": "Alumni User",
    },
}

public_posts = [
    {
        "id": 1,
        "name": "Priya Menon",
        "role": "Alumni Mentor",
        "message": "I am available for resume reviews this weekend.",
        "created_at": datetime.utcnow().isoformat() + "Z",
    },
    {
        "id": 2,
        "name": "Rahul Iyer",
        "role": "Startup Founder (Batch 2018)",
        "message": "We are hiring backend interns for summer.",
        "created_at": datetime.utcnow().isoformat() + "Z",
    },
]

direct_messages = [
    {
        "id": 1,
        "from_username": "owner",
        "to_username": "user",
        "message": "Welcome to Alumni Nexus. Let us start with your goals.",
        "created_at": datetime.utcnow().isoformat() + "Z",
    }
]

notifications = {
    "owner": [],
    "user": [
        {
            "id": 1,
            "text": "You received a message from Platform Owner.",
            "created_at": datetime.utcnow().isoformat() + "Z",
            "read": False,
        }
    ],
}

contacts = []


def _validate_text(value: str, min_len: int = 1, max_len: int = 240) -> bool:
    if not isinstance(value, str):
        return False
    cleaned = value.strip()
    return min_len <= len(cleaned) <= max_len


def _current_user():
    username = session.get("username")
    if not username or username not in users:
        return None
    user = users[username]
    return {
        "username": username,
        "role": user["role"],
        "display_name": user["display_name"],
    }


def _unread_count(username: str) -> int:
    return sum(1 for item in notifications.get(username, []) if not item["read"])


def _add_notification(username: str, text: str) -> None:
    entries = notifications.setdefault(username, [])
    new_id = entries[-1]["id"] + 1 if entries else 1
    entries.append(
        {
            "id": new_id,
            "text": text,
            "created_at": datetime.utcnow().isoformat() + "Z",
            "read": False,
        }
    )


def login_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user = _current_user()
        if user is None:
            return jsonify({"error": "Login required."}), 401
        return fn(*args, **kwargs)

    return wrapper


@app.get("/")
def index():
    return send_from_directory(".", "index.html")


@app.get("/styles.css")
def styles():
    return send_from_directory(".", "styles.css")


@app.get("/script.js")
def script():
    return send_from_directory(".", "script.js")


@app.get("/network")
def network():
    return redirect("/?view=network")


@app.get("/messages")
def messages_route():
    return redirect("/?view=messages")


@app.get("/jobs")
def jobs():
    return redirect("/?view=jobs")


@app.get("/mentor-requests")
def mentor_requests():
    return redirect("/?view=network")


@app.get("/startup-hiring")
def startup_hiring():
    return redirect("/?view=jobs")


@app.get("/alumni-chapters")
def alumni_chapters():
    return redirect("/?view=network")


@app.get("/events-calendar")
def events_calendar():
    return redirect("/?view=jobs")


@app.get("/api/session")
def get_session_state():
    user = _current_user()
    if user is None:
        return jsonify({"authenticated": False})
    return jsonify(
        {
            "authenticated": True,
            "username": user["username"],
            "role": user["role"],
            "display_name": user["display_name"],
            "unread_notifications": _unread_count(user["username"]),
        }
    )


@app.post("/api/login")
def login():
    payload = request.get_json(silent=True) or {}
    username = payload.get("username", "").strip().lower()
    password = payload.get("password", "")

    user = users.get(username)
    if user is None or not check_password_hash(user["password_hash"], password):
        return jsonify({"error": "Invalid username or password."}), 401

    session["username"] = username
    return jsonify(
        {
            "message": "Logged in successfully.",
            "username": username,
            "role": user["role"],
            "display_name": user["display_name"],
            "unread_notifications": _unread_count(username),
        }
    )


@app.post("/api/logout")
def logout():
    session.clear()
    return jsonify({"message": "Logged out."})


@app.get("/api/feed")
def get_feed():
    with store_lock:
        ordered = sorted(public_posts, key=lambda item: item["id"], reverse=True)
    return jsonify({"posts": ordered})


@app.post("/api/feed")
@login_required
def create_feed_post():
    payload = request.get_json(silent=True) or {}
    text = payload.get("message", "")

    if not _validate_text(text, max_len=240):
        return jsonify({"error": "Message is required (1-240 characters)."}), 400

    current = _current_user()
    with store_lock:
        post_id = public_posts[-1]["id"] + 1 if public_posts else 1
        entry = {
            "id": post_id,
            "name": current["display_name"],
            "role": "Platform Owner" if current["role"] == "owner" else "Alumni User",
            "message": text.strip(),
            "created_at": datetime.utcnow().isoformat() + "Z",
        }
        public_posts.append(entry)

    return jsonify({"message": "Post created.", "data": entry}), 201


@app.get("/api/messages")
@login_required
def get_direct_messages():
    current = _current_user()
    username = current["username"]

    with store_lock:
        visible = [
            item
            for item in direct_messages
            if username in (item["from_username"], item["to_username"])
        ]
        ordered = sorted(visible, key=lambda item: item["id"])
    return jsonify({"messages": ordered})


@app.post("/api/messages")
@login_required
def create_direct_message():
    payload = request.get_json(silent=True) or {}
    text = payload.get("message", "")

    if not _validate_text(text, max_len=240):
        return jsonify({"error": "Message is required (1-240 characters)."}), 400

    current = _current_user()
    sender = current["username"]
    receiver = "owner" if sender != "owner" else "user"

    with store_lock:
        message_id = direct_messages[-1]["id"] + 1 if direct_messages else 1
        entry = {
            "id": message_id,
            "from_username": sender,
            "to_username": receiver,
            "message": text.strip(),
            "created_at": datetime.utcnow().isoformat() + "Z",
        }
        direct_messages.append(entry)
        _add_notification(
            receiver,
            f"You received a message from {current['display_name']}.",
        )

    return jsonify({"message": "Message sent.", "data": entry}), 201


@app.get("/api/notifications")
@login_required
def get_notifications():
    current = _current_user()
    username = current["username"]
    with store_lock:
        ordered = sorted(
            notifications.get(username, []),
            key=lambda item: item["id"],
            reverse=True,
        )
    return jsonify(
        {"notifications": ordered, "unread_count": _unread_count(username)}
    )


@app.post("/api/notifications/read-all")
@login_required
def read_all_notifications():
    current = _current_user()
    username = current["username"]
    with store_lock:
        for item in notifications.get(username, []):
            item["read"] = True
    return jsonify({"message": "Notifications marked as read."})


@app.post("/api/contact")
def create_contact():
    payload = request.get_json(silent=True) or {}
    name = payload.get("name", "")
    email = payload.get("email", "")
    organization = payload.get("organization", "")

    if not _validate_text(name, max_len=80):
        return jsonify({"error": "Name is required (1-80 characters)."}), 400
    if not _validate_text(email, max_len=120) or "@" not in email:
        return jsonify({"error": "Valid email is required."}), 400
    if not _validate_text(organization, max_len=120):
        return jsonify({"error": "Organization is required (1-120 characters)."}), 400

    with store_lock:
        contacts.append(
            {
                "name": name.strip(),
                "email": email.strip(),
                "organization": organization.strip(),
                "created_at": datetime.utcnow().isoformat() + "Z",
            }
        )

    return jsonify({"message": "Contact request received."}), 201


if __name__ == "__main__":
    app.run(debug=True, port=5001)
