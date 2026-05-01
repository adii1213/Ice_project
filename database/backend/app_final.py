from flask import Flask, jsonify, request
from flask_cors import CORS
import mysql.connector
import jwt
import bcrypt
from datetime import datetime, timedelta
from functools import wraps
import random
import string
import json

app = Flask(**name**)
CORS(app)
app.config['SECRET_KEY'] = 'ice-computer-institute-secret-key-2024'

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

```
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
```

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
data = jwt.decode(token, app.config['SECRET_KEY'], algorithms=['HS256'])
request.user = data
except:
return jsonify({'message': 'Invalid token'}), 401
return f(*args, **kwargs)
return wrapper

# ================= SERIALIZER =================

def serialize_rows(rows):
if rows is None:
return None
return [serialize_row(r) for r in rows]

def serialize_row(row):
if row is None:
return None

```
result = {}

for key, value in row.items():

    if isinstance(value, datetime):
        result[key] = value.isoformat()

    elif key == 'is_active':
        result[key] = bool(value)

    elif hasattr(value, '__float__'):
        result[key] = float(value)

    elif isinstance(value, timedelta):
        result[key] = str(value)

    elif isinstance(value, bytes):
        result[key] = value.decode()

    else:
        result[key] = value

return result
```

# ================= LOGIN =================

@app.route('/api/login', methods=['POST'])
def login():
data = request.get_json()

```
user = DB.fetch_one(
    "SELECT * FROM users WHERE username=%s AND is_active=TRUE",
    (data['username'],)
)

if not user or not verify_password(data['password'], user['password']):
    return jsonify({'message': 'Invalid credentials'}), 401

token = generate_token(user['user_id'], user['role'])

return jsonify({
    'token': token,
    'user': {
        'user_id': user['user_id'],
        'username': user['username'],
        'role': user['role'],
        'full_name': user['full_name'],
        'email': user['email']
    }
})
```

# ================= USERS =================

@app.route('/api/users', methods=['GET'])
@token_required
def get_users():
users = DB.fetch_all("SELECT * FROM users")
return jsonify({'users': serialize_rows(users)})

# ================= ADMIN SETUP =================

@app.route('/api/setup/create-admin', methods=['POST'])
def create_admin():
existing = DB.fetch_one("SELECT * FROM users WHERE role='admin'")
if existing:
return jsonify({'message': 'Admin already exists'}), 400

```
hashed = hash_password('admin123')

DB.execute(
    "INSERT INTO users (username,password,email,role,full_name) VALUES (%s,%s,%s,%s,%s)",
    ('admin', hashed, 'admin@ice.com', 'admin', 'System Admin')
)

return jsonify({
    'message': 'Admin created',
    'username': 'admin',
    'password': 'admin123'
})
```

# ================= RUN =================

if **name** == '**main**':
print("Server running on http://localhost:5000")
app.run(debug=True)
