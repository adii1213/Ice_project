from flask import Flask, jsonify, request
from flask_cors import CORS
import mysql.connector
import jwt
import bcrypt
from datetime import datetime, timedelta
from functools import wraps

# ================= APP =================

app = Flask(__name__)
CORS(app)
app.config['SECRET_KEY'] = 'ice-computer-institute-secret-key-2024'

# ================= DB CONFIG =================

DB_CONFIG = {
'host': 'localhost',
'user': 'root',
'password': 'Adii@1213',
'database': 'ice_institute'
}

# ================= DATABASE =================

class DB:
    @staticmethod
    def get_connection():
        return mysql.connector.connect(**DB_CONFIG)

@staticmethod
def fetch_one(query, params=None):
    conn = DB.get_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute(query, params or ())
    result = cursor.fetchone()
    cursor.close()
    conn.close()
    return result

@staticmethod
def fetch_all(query, params=None):
    conn = DB.get_connection()
    cursor = conn.cursor(dictionary=True)
    cursor.execute(query, params or ())
    result = cursor.fetchall()
    cursor.close()
    conn.close()
    return result

@staticmethod
def execute(query, params=None):
    conn = DB.get_connection()
    cursor = conn.cursor()
    cursor.execute(query, params or ())
    conn.commit()
    last_id = cursor.lastrowid
    cursor.close()
    conn.close()
    return last_id

# ================= AUTH =================

def hash_password(password):
return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password, hashed):
return bcrypt.checkpw(password.encode(), hashed.encode())

def generate_token(user_id, role):
payload = {
'user_id': user_id,
'role': role,
'exp': datetime.utcnow() + timedelta(days=1)
}
return jwt.encode(payload, app.config['SECRET_KEY'], algorithm='HS256')

def token_required(f):
@wraps(f)
def wrapper(*args, **kwargs):
token = request.headers.get('Authorization')
if not token:
return jsonify({'message': 'Token missing'}), 401
try:
token = token.split(" ")[1]
request.user = jwt.decode(token, app.config['SECRET_KEY'], algorithms=['HS256'])
except:
return jsonify({'message': 'Invalid token'}), 401
return f(*args, **kwargs)
return wrapper

# ================= SERIALIZER =================

def serialize_row(row):
if not row:
return None

result = {}
for key, value in row.items():
    if isinstance(value, datetime):
        result[key] = value.isoformat()
    elif key == 'is_active':
        result[key] = bool(value)
    elif hasattr(value, '__float__'):
        result[key] = float(value)
    elif isinstance(value, bytes):
        result[key] = value.decode()
    else:
        result[key] = value
return result

def serialize_rows(rows):
return [serialize_row(r) for r in rows] if rows else []

# ================= LOGIN =================

@app.route('/api/login', methods=['POST'])
def login():
data = request.get_json()

user = DB.fetch_one(
    "SELECT * FROM users WHERE username=%s AND is_active=TRUE",
    (data['username'],)
)

if not user or not verify_password(data['password'], user['password']):
    return jsonify({'message': 'Invalid credentials'}), 401

token = generate_token(user['user_id'], user['role'])

return jsonify({
    'token': token,
    'user': serialize_row(user)
})

# ================= DASHBOARD =================

@app.route('/api/dashboard/stats', methods=['GET'])
@token_required
def dashboard_stats():
students = DB.fetch_one("SELECT COUNT(*) as total FROM users WHERE role='student'")
courses = DB.fetch_one("SELECT COUNT(*) as total FROM courses")

return jsonify({
    'total_students': students['total'],
    'total_courses': courses['total']
})

# ================= USERS =================

@app.route('/api/users', methods=['GET'])
@token_required
def get_users():
users = DB.fetch_all("SELECT * FROM users")
return jsonify({'users': serialize_rows(users)})

# ================= COURSES =================

@app.route('/api/courses', methods=['GET'])
@token_required
def get_courses():
courses = DB.fetch_all("SELECT * FROM courses")
return jsonify({'courses': serialize_rows(courses)})

# ================= BATCHES =================

@app.route('/api/batches', methods=['GET'])
@token_required
def get_batches():
batches = DB.fetch_all("SELECT * FROM batches")
return jsonify({'batches': serialize_rows(batches)})

# ================= PAYMENTS =================

@app.route('/api/payments', methods=['GET'])
@token_required
def get_payments():
payments = DB.fetch_all("SELECT * FROM payments")
return jsonify({'payments': serialize_rows(payments)})

# ================= EXAMS =================

@app.route('/api/exams', methods=['GET'])
@token_required
def get_exams():
exams = DB.fetch_all("SELECT * FROM exams")
return jsonify({'exams': serialize_rows(exams)})

# ================= CERTIFICATES =================

@app.route('/api/certificates', methods=['GET'])
@token_required
def get_certificates():
certificates = DB.fetch_all("SELECT * FROM certificates")
return jsonify({'certificates': serialize_rows(certificates)})

# ================= ADMIN SETUP =================

@app.route('/api/setup/create-admin', methods=['POST'])
def create_admin():
existing = DB.fetch_one("SELECT * FROM users WHERE role='admin'")
if existing:
return jsonify({'message': 'Admin already exists'}), 400

hashed = hash_password('admin123')

DB.execute(
    "INSERT INTO users (username, password, email, role, full_name) VALUES (%s, %s, %s, %s, %s)",
    ('admin', hashed, 'admin@ice.com', 'admin', 'System Admin')
)

return jsonify({
    'message': 'Admin created',
    'username': 'admin',
    'password': 'admin123'
})

# ================= RUN =================

if __name__ == '__main__':
print("Running on http://localhost:5000")
app.run(debug=True)
