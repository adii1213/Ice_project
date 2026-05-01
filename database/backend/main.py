# ============================================================
#   ICE Computer Institute - Backend API
#   File: main.py
#   Run:  python main.py
#   URL:  http://localhost:5000
# ============================================================

from flask import Flask, jsonify, request, send_file
from flask_cors import CORS
import mysql.connector
import jwt
import bcrypt
from datetime import datetime, timedelta
from functools import wraps
import random
import string
import os
import base64

# ==================== APP SETUP ====================
app = Flask(__name__)

CORS(app,
     origins="*",
     allow_headers=["Content-Type", "Authorization"],
     methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"]
)

app.config['SECRET_KEY'] = 'ice-computer-institute-2024-secret'

# ==================== PUT YOUR MYSQL PASSWORD HERE ====================
DB_CONFIG = {
    'host':     'localhost',
    'user':     'root',
    'password': 'Adii@1213',          # <-- YOUR MYSQL PASSWORD
    'database': 'ice_institute'
}
# ======================================================================

UPLOAD_FOLDER = 'uploads/profiles'
os.makedirs(UPLOAD_FOLDER, exist_ok=True)


# ==================== CORS ====================
@app.after_request
def add_cors(response):
    response.headers['Access-Control-Allow-Origin']  = '*'
    response.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
    response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS, PATCH'
    return response


@app.before_request
def handle_options():
    if request.method == 'OPTIONS':
        resp = app.make_default_options_response()
        resp.headers['Access-Control-Allow-Origin']  = '*'
        resp.headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization'
        resp.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS, PATCH'
        return resp


# ==================== DATABASE ====================
class DB:

    @staticmethod
    def connect():
        return mysql.connector.connect(
            host=DB_CONFIG['host'],
            user=DB_CONFIG['user'],
            password=DB_CONFIG['password'],
            database=DB_CONFIG['database'],
            autocommit=False
        )

    @staticmethod
    def fetch_one(query, params=None):
        conn = cursor = None
        try:
            conn   = DB.connect()
            cursor = conn.cursor(dictionary=True)
            cursor.execute(query, params or ())
            return cursor.fetchone()
        except Exception as e:
            print(f'[DB fetch_one ERROR] {e}')
            raise
        finally:
            if cursor: cursor.close()
            if conn:   conn.close()

    @staticmethod
    def fetch_all(query, params=None):
        conn = cursor = None
        try:
            conn   = DB.connect()
            cursor = conn.cursor(dictionary=True)
            cursor.execute(query, params or ())
            return cursor.fetchall()
        except Exception as e:
            print(f'[DB fetch_all ERROR] {e}')
            raise
        finally:
            if cursor: cursor.close()
            if conn:   conn.close()

    @staticmethod
    def execute(query, params=None):
        conn = cursor = None
        try:
            conn   = DB.connect()
            cursor = conn.cursor()
            cursor.execute(query, params or ())
            conn.commit()
            return cursor.lastrowid
        except Exception as e:
            if conn: conn.rollback()
            print(f'[DB execute ERROR] {e}')
            raise
        finally:
            if cursor: cursor.close()
            if conn:   conn.close()


# ==================== SERIALIZER ====================
def row(r):
    if r is None:
        return None
    out = {}
    for k, v in r.items():
        if isinstance(v, datetime):
            out[k] = v.isoformat()
        elif isinstance(v, timedelta):
            out[k] = str(v)
        elif hasattr(v, '__float__'):
            out[k] = float(v)
        elif isinstance(v, bytes):
            out[k] = v.decode('utf-8')
        else:
            out[k] = v
    return out


def rows(rs):
    return [row(r) for r in (rs or [])]


# ==================== AUTH HELPERS ====================
def hash_pw(password):
    return bcrypt.hashpw(
        password.encode('utf-8'), bcrypt.gensalt()
    ).decode('utf-8')


def check_pw(password, hashed):
    try:
        return bcrypt.checkpw(
            password.encode('utf-8'), hashed.encode('utf-8')
        )
    except Exception:
        return False


def make_token(user_id, role):
    return jwt.encode(
        {
            'user_id': user_id,
            'role':    role,
            'exp':     datetime.utcnow() + timedelta(days=1)
        },
        app.config['SECRET_KEY'],
        algorithm='HS256'
    )


def token_required(f):
    @wraps(f)
    def inner(*args, **kwargs):
        auth = request.headers.get('Authorization', '')
        if not auth:
            return jsonify({'message': 'Token missing'}), 401
        try:
            token   = auth.replace('Bearer ', '').strip()
            payload = jwt.decode(
                token,
                app.config['SECRET_KEY'],
                algorithms=['HS256']
            )
            request.user = payload
        except jwt.ExpiredSignatureError:
            return jsonify({'message': 'Token expired, please login again'}), 401
        except Exception:
            return jsonify({'message': 'Token invalid'}), 401
        return f(*args, **kwargs)
    return inner


def admin_only(f):
    @wraps(f)
    def inner(*args, **kwargs):
        if request.user.get('role') != 'admin':
            return jsonify({'message': 'Admin access required'}), 403
        return f(*args, **kwargs)
    return inner


def staff_only(f):
    @wraps(f)
    def inner(*args, **kwargs):
        if request.user.get('role') not in ('admin', 'teacher'):
            return jsonify({'message': 'Staff access required'}), 403
        return f(*args, **kwargs)
    return inner


def grade(marks, total):
    if not total:
        return 'F'
    p = (float(marks) / float(total)) * 100
    if p >= 90: return 'A+'
    if p >= 80: return 'A'
    if p >= 70: return 'B+'
    if p >= 60: return 'B'
    if p >= 50: return 'C'
    if p >= 40: return 'D'
    return 'F'


def cert_no():
    return f"ICE/{datetime.now().year}/{''.join(random.choices(string.digits, k=6))}"


def emp_id():
    return f"ICE-T-{datetime.now().year}-{''.join(random.choices(string.digits, k=4))}"


def today():
    return str(datetime.now().date())


# ============================================================
#   ROUTES
# ============================================================

# ── Health ───────────────────────────────────────────────────
@app.route('/api/health', methods=['GET'])
def health():
    try:
        DB.fetch_one('SELECT 1')
        return jsonify({
            'status':   'healthy',
            'database': 'connected',
            'time':     datetime.now().isoformat()
        }), 200
    except Exception as e:
        return jsonify({'status': 'unhealthy', 'error': str(e)}), 500


# ── Init ─────────────────────────────────────────────────────
@app.route('/api/init', methods=['GET'])
def init():
    try:
        if DB.fetch_one("SELECT user_id FROM users WHERE role='admin'"):
            return jsonify({
                'message':  'Admin already exists',
                'username': 'admin',
                'password': 'admin123'
            }), 200
        DB.execute(
            """INSERT INTO users
               (username,password,email,role,full_name,phone)
               VALUES(%s,%s,%s,%s,%s,%s)""",
            ('admin', hash_pw('admin123'), 'admin@ice.com',
             'admin', 'System Administrator', '1234567890')
        )
        return jsonify({
            'message':  'Admin created!',
            'username': 'admin',
            'password': 'admin123'
        }), 201
    except Exception as e:
        return jsonify({'error': str(e)}), 500


# ── Login ─────────────────────────────────────────────────────
@app.route('/api/login', methods=['POST'])
def login():
    data     = request.get_json(silent=True) or {}
    username = data.get('username', '').strip()
    password = data.get('password', '')

    if not username or not password:
        return jsonify({'message': 'Username and password required'}), 400

    try:
        u = DB.fetch_one(
            'SELECT * FROM users WHERE username=%s AND is_active=TRUE',
            (username,)
        )
    except Exception as e:
        return jsonify({'message': f'DB error: {e}'}), 500

    if not u or not check_pw(password, u['password']):
        return jsonify({'message': 'Invalid username or password'}), 401

    return jsonify({
        'token': make_token(u['user_id'], u['role']),
        'user': {
            'user_id':   u['user_id'],
            'username':  u['username'],
            'role':      u['role'],
            'full_name': u['full_name'],
            'email':     u['email']
        }
    }), 200


# ── Users ─────────────────────────────────────────────────────
@app.route('/api/users', methods=['GET'])
@token_required
def get_users():
    role_filter = request.args.get('role')
    try:
        q = """SELECT user_id,username,email,role,full_name,
                      phone,address,date_of_birth,gender,
                      is_active,created_at
               FROM users """
        if role_filter:
            result = DB.fetch_all(
                q + 'WHERE role=%s ORDER BY full_name', (role_filter,)
            )
        else:
            result = DB.fetch_all(q + 'ORDER BY full_name')
        return jsonify({'users': rows(result)}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/users', methods=['POST'])
@token_required
@admin_only
def create_user():
    data = request.get_json(silent=True) or {}
    for f in ['username', 'password', 'email', 'role', 'full_name']:
        if not data.get(f):
            return jsonify({'message': f'{f} is required'}), 400
    try:
        if DB.fetch_one(
            'SELECT user_id FROM users WHERE username=%s OR email=%s',
            (data['username'], data['email'])
        ):
            return jsonify({'message': 'Username or email already exists'}), 400

        uid = DB.execute(
            """INSERT INTO users
               (username,password,email,role,full_name,
                phone,address,date_of_birth,gender)
               VALUES(%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
            (
                data['username'],
                hash_pw(data['password']),
                data['email'],
                data['role'],
                data['full_name'],
                data.get('phone')         or None,
                data.get('address')       or None,
                data.get('date_of_birth') or None,
                data.get('gender')        or None
            )
        )

        if data['role'] == 'teacher':
            try:
                DB.execute(
                    """INSERT INTO teacher_details
                       (user_id,employee_id,base_salary,joining_date)
                       VALUES(%s,%s,0,%s)""",
                    (uid, emp_id(), today())
                )
            except Exception:
                pass

        return jsonify({'message': 'User created', 'user_id': uid}), 201
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/users/<int:uid>', methods=['GET'])
@token_required
def get_user(uid):
    try:
        u = DB.fetch_one(
            """SELECT user_id,username,email,role,full_name,
                      phone,address,date_of_birth,gender,
                      is_active,created_at
               FROM users WHERE user_id=%s""",
            (uid,)
        )
        if u:
            return jsonify({'user': row(u)}), 200
        return jsonify({'message': 'User not found'}), 404
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/users/<int:uid>', methods=['PUT'])
@token_required
@admin_only
def update_user(uid):
    data = request.get_json(silent=True) or {}
    fields, params = [], []
    for f in ['full_name','email','phone','address',
              'date_of_birth','gender','is_active']:
        if f in data:
            fields.append(f'{f}=%s')
            params.append(data[f] or None)
    if data.get('password'):
        fields.append('password=%s')
        params.append(hash_pw(data['password']))
    if not fields:
        return jsonify({'message': 'Nothing to update'}), 400
    try:
        params.append(uid)
        DB.execute(
            f"UPDATE users SET {','.join(fields)} WHERE user_id=%s",
            tuple(params)
        )
        return jsonify({'message': 'User updated'}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/users/<int:uid>', methods=['DELETE'])
@token_required
@admin_only
def delete_user(uid):
    try:
        DB.execute(
            'UPDATE users SET is_active=FALSE WHERE user_id=%s', (uid,)
        )
        return jsonify({'message': 'User deactivated'}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


# ── Teachers (alias routes) ───────────────────────────────────
@app.route('/api/teachers', methods=['GET'])
@token_required
def get_teachers():
    try:
        result = DB.fetch_all(
            """SELECT user_id,username,email,role,full_name,
                      phone,address,date_of_birth,gender,
                      is_active,created_at
               FROM users
               WHERE role='teacher'
               ORDER BY full_name"""
        )
        return jsonify({'users': rows(result)}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/teachers', methods=['POST'])
@token_required
@admin_only
def create_teacher():
    data = request.get_json(silent=True) or {}
    data['role'] = 'teacher'

    for f in ['username', 'password', 'email', 'full_name']:
        if not data.get(f):
            return jsonify({'message': f'{f} is required'}), 400
    try:
        if DB.fetch_one(
            'SELECT user_id FROM users WHERE username=%s OR email=%s',
            (data['username'], data['email'])
        ):
            return jsonify({'message': 'Username or email already exists'}), 400

        uid = DB.execute(
            """INSERT INTO users
               (username,password,email,role,full_name,
                phone,address,date_of_birth,gender)
               VALUES(%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
            (
                data['username'],
                hash_pw(data['password']),
                data['email'],
                'teacher',
                data['full_name'],
                data.get('phone')         or None,
                data.get('address')       or None,
                data.get('date_of_birth') or None,
                data.get('gender')        or None
            )
        )
        try:
            DB.execute(
                """INSERT INTO teacher_details
                   (user_id,employee_id,base_salary,joining_date)
                   VALUES(%s,%s,0,%s)""",
                (uid, emp_id(), today())
            )
        except Exception:
            pass

        return jsonify({'message': 'Teacher created', 'user_id': uid}), 201
    except Exception as e:
        return jsonify({'message': str(e)}), 500


# ── Teacher Details ───────────────────────────────────────────
@app.route('/api/teachers/<int:uid>/details', methods=['GET'])
@token_required
@admin_only
def get_teacher_details(uid):
    try:
        d = DB.fetch_one(
            """SELECT td.*,u.full_name,u.email,u.phone,
                      u.gender,u.date_of_birth,u.username,
                      u.is_active,u.created_at AS joined_system
               FROM teacher_details td
               JOIN users u ON td.user_id=u.user_id
               WHERE td.user_id=%s""",
            (uid,)
        )
        if not d:
            DB.execute(
                """INSERT INTO teacher_details
                   (user_id,employee_id,base_salary,joining_date)
                   VALUES(%s,%s,0,%s)""",
                (uid, emp_id(), today())
            )
            d = DB.fetch_one(
                """SELECT td.*,u.full_name,u.email,u.phone,
                          u.gender,u.date_of_birth,u.username,
                          u.is_active,u.created_at AS joined_system
                   FROM teacher_details td
                   JOIN users u ON td.user_id=u.user_id
                   WHERE td.user_id=%s""",
                (uid,)
            )

        batches = DB.fetch_all(
            """SELECT b.batch_id,b.batch_name,c.course_name,
                      b.status,b.timing,b.start_date,b.end_date,
                      (SELECT COUNT(*) FROM enrollments
                       WHERE batch_id=b.batch_id
                         AND status='active') AS student_count
               FROM batches b
               JOIN courses c ON b.course_id=c.course_id
               WHERE b.teacher_id=%s
               ORDER BY b.start_date DESC""",
            (uid,)
        )

        return jsonify({
            'details': row(d),
            'batches': rows(batches)
        }), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/teachers/<int:uid>/details', methods=['PUT'])
@token_required
@admin_only
def update_teacher_details(uid):
    data = request.get_json(silent=True) or {}
    allowed = [
        'qualification','specialization','experience_years',
        'joining_date','department','address',
        'emergency_contact','emergency_contact_name',
        'bank_account','bank_name','pan_number','aadhar_number',
        'base_salary','allowances','deductions','profile_picture'
    ]
    fields, params = [], []
    for f in allowed:
        if f in data:
            fields.append(f'{f}=%s')
            params.append(data[f])

    if not fields:
        return jsonify({'message': 'Nothing to update'}), 400

    try:
        if DB.fetch_one(
            'SELECT detail_id FROM teacher_details WHERE user_id=%s', (uid,)
        ):
            params.append(uid)
            DB.execute(
                f"UPDATE teacher_details SET {','.join(fields)} WHERE user_id=%s",
                tuple(params)
            )
        else:
            DB.execute(
                """INSERT INTO teacher_details
                   (user_id,employee_id,base_salary)
                   VALUES(%s,%s,%s)""",
                (uid, emp_id(), data.get('base_salary', 0))
            )
        return jsonify({'message': 'Teacher details updated'}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/teachers/<int:uid>/upload-photo', methods=['POST'])
@token_required
@admin_only
def upload_photo(uid):
    data  = request.get_json(silent=True) or {}
    photo = data.get('photo', '')
    if not photo:
        return jsonify({'message': 'No photo provided'}), 400
    try:
        b64 = photo.split(',')[1] if ',' in photo else photo
        img = base64.b64decode(b64)
    except Exception:
        return jsonify({'message': 'Invalid photo data'}), 400

    fname    = f'teacher_{uid}_{int(datetime.now().timestamp())}.jpg'
    filepath = os.path.join(UPLOAD_FOLDER, fname)
    with open(filepath, 'wb') as fh:
        fh.write(img)

    url = f'/api/uploads/profiles/{fname}'
    DB.execute(
        'UPDATE teacher_details SET profile_picture=%s WHERE user_id=%s',
        (url, uid)
    )
    return jsonify({'message': 'Photo uploaded', 'url': url}), 200


@app.route('/api/uploads/profiles/<path:fname>', methods=['GET'])
def serve_photo(fname):
    fp = os.path.join(UPLOAD_FOLDER, fname)
    if os.path.exists(fp):
        return send_file(fp, mimetype='image/jpeg')
    return jsonify({'message': 'Not found'}), 404


# ── Salary ────────────────────────────────────────────────────
@app.route('/api/salary', methods=['GET'])
@token_required
@admin_only
def get_salary():
    tid   = request.args.get('teacher_id')
    month = request.args.get('month')
    q = """SELECT sr.*,u.full_name AS teacher_name,
                  td.employee_id,td.department,
                  gb.full_name AS generated_by_name
           FROM salary_records sr
           JOIN users u ON sr.teacher_id=u.user_id
           LEFT JOIN teacher_details td ON sr.teacher_id=td.user_id
           JOIN users gb ON sr.generated_by=gb.user_id
           WHERE 1=1"""
    params = []
    if tid:   q += ' AND sr.teacher_id=%s'; params.append(int(tid))
    if month: q += ' AND sr.month=%s';      params.append(month)
    q += ' ORDER BY sr.month DESC,u.full_name'
    try:
        return jsonify({
            'salary_records': rows(
                DB.fetch_all(q, tuple(params) if params else None)
            )
        }), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/salary/summary', methods=['GET'])
@token_required
@admin_only
def salary_summary():
    month = request.args.get('month', datetime.now().strftime('%Y-%m'))
    try:
        data = DB.fetch_all(
            """SELECT u.full_name AS teacher_name,
                      td.employee_id,td.department,
                      sr.salary_id,sr.month,
                      sr.base_salary,sr.allowances,sr.deductions,
                      sr.bonus,sr.net_salary,
                      sr.payment_status,sr.payment_date,sr.payment_method
               FROM salary_records sr
               JOIN users u ON sr.teacher_id=u.user_id
               LEFT JOIN teacher_details td ON sr.teacher_id=td.user_id
               WHERE sr.month=%s
               ORDER BY u.full_name""",
            (month,)
        )
        total_net     = sum(float(s.get('net_salary') or 0) for s in data)
        total_paid    = sum(float(s.get('net_salary') or 0) for s in data if s.get('payment_status') == 'paid')
        total_pending = sum(float(s.get('net_salary') or 0) for s in data if s.get('payment_status') == 'pending')
        return jsonify({
            'summary': rows(data),
            'totals': {
                'total_net':      total_net,
                'total_paid':     total_paid,
                'total_pending':  total_pending,
                'total_teachers': len(data)
            }
        }), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/salary/generate', methods=['POST'])
@token_required
@admin_only
def generate_salary():
    data  = request.get_json(silent=True) or {}
    tid   = data.get('teacher_id')
    month = data.get('month')
    if not tid or not month:
        return jsonify({'message': 'teacher_id and month required'}), 400
    try:
        if DB.fetch_one(
            'SELECT salary_id FROM salary_records WHERE teacher_id=%s AND month=%s',
            (int(tid), month)
        ):
            return jsonify({'message': f'Salary already generated for {month}'}), 400

        td   = DB.fetch_one('SELECT * FROM teacher_details WHERE user_id=%s', (int(tid),))
        base = float(td.get('base_salary') or 0) if td else 0
        alw  = float(data.get('allowances', (td.get('allowances') or 0) if td else 0))
        ded  = float(data.get('deductions', (td.get('deductions') or 0) if td else 0))
        bon  = float(data.get('bonus', 0))
        net  = base + alw + bon - ded

        sid = DB.execute(
            """INSERT INTO salary_records
               (teacher_id,month,base_salary,allowances,deductions,
                bonus,net_salary,payment_status,remarks,generated_by)
               VALUES(%s,%s,%s,%s,%s,%s,%s,'pending',%s,%s)""",
            (int(tid), month, base, alw, ded, bon, net,
             data.get('remarks',''), request.user['user_id'])
        )
        return jsonify({
            'message': 'Salary generated',
            'salary':  row(DB.fetch_one(
                'SELECT * FROM salary_records WHERE salary_id=%s', (sid,)
            ))
        }), 201
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/salary/bulk-generate', methods=['POST'])
@token_required
@admin_only
def bulk_generate():
    data  = request.get_json(silent=True) or {}
    month = data.get('month')
    if not month:
        return jsonify({'message': 'Month required'}), 400
    try:
        teachers = DB.fetch_all(
            """SELECT u.user_id,td.base_salary,td.allowances,td.deductions
               FROM users u
               LEFT JOIN teacher_details td ON u.user_id=td.user_id
               WHERE u.role='teacher' AND u.is_active=TRUE"""
        )
        generated = skipped = 0
        for t in teachers:
            if DB.fetch_one(
                'SELECT salary_id FROM salary_records WHERE teacher_id=%s AND month=%s',
                (t['user_id'], month)
            ):
                skipped += 1
                continue
            base = float(t.get('base_salary') or 0)
            alw  = float(t.get('allowances')  or 0)
            ded  = float(t.get('deductions')  or 0)
            net  = base + alw - ded
            DB.execute(
                """INSERT INTO salary_records
                   (teacher_id,month,base_salary,allowances,deductions,
                    bonus,net_salary,payment_status,generated_by)
                   VALUES(%s,%s,%s,%s,%s,0,%s,'pending',%s)""",
                (t['user_id'], month, base, alw, ded, net,
                 request.user['user_id'])
            )
            generated += 1
        return jsonify({
            'message':   f'Generated {generated}, skipped {skipped}',
            'generated': generated,
            'skipped':   skipped
        }), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/salary/<int:sid>/pay', methods=['PUT'])
@token_required
@admin_only
def pay_salary(sid):
    data = request.get_json(silent=True) or {}
    try:
        DB.execute(
            """UPDATE salary_records
               SET payment_status='paid',
                   payment_date=%s,
                   payment_method=%s,
                   remarks=%s
               WHERE salary_id=%s""",
            (
                data.get('payment_date', today()),
                data.get('payment_method', 'bank_transfer'),
                data.get('remarks', ''),
                sid
            )
        )
        return jsonify({'message': 'Marked as paid'}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


# ── Courses ───────────────────────────────────────────────────
@app.route('/api/courses', methods=['GET'])
@token_required
def get_courses():
    try:
        return jsonify({'courses': rows(DB.fetch_all(
            """SELECT c.*,
                   (SELECT COUNT(*) FROM batches
                    WHERE course_id=c.course_id) AS total_batches,
                   (SELECT COUNT(*) FROM enrollments e
                    JOIN batches b ON e.batch_id=b.batch_id
                    WHERE b.course_id=c.course_id
                      AND e.status='active') AS total_students
               FROM courses c
               WHERE c.is_active=TRUE
               ORDER BY c.course_name"""
        ))}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/courses', methods=['POST'])
@token_required
@admin_only
def create_course():
    data = request.get_json(silent=True) or {}
    for f in ['course_code','course_name','duration_months','fee']:
        if not data.get(f):
            return jsonify({'message': f'{f} is required'}), 400
    try:
        cid = DB.execute(
            """INSERT INTO courses
               (course_code,course_name,description,duration_months,fee)
               VALUES(%s,%s,%s,%s,%s)""",
            (
                data['course_code'],
                data['course_name'],
                data.get('description', ''),
                int(data['duration_months']),
                float(data['fee'])
            )
        )
        return jsonify({'message': 'Course created', 'course_id': cid}), 201
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/courses/<int:cid>', methods=['GET'])
@token_required
def get_course(cid):
    try:
        c = DB.fetch_one(
            'SELECT * FROM courses WHERE course_id=%s', (cid,)
        )
        if not c:
            return jsonify({'message': 'Not found'}), 404

        b = DB.fetch_all(
            """SELECT b.*,u.full_name AS teacher_name,
                      (SELECT COUNT(*) FROM enrollments
                       WHERE batch_id=b.batch_id
                         AND status='active') AS enrolled
               FROM batches b
               LEFT JOIN users u ON b.teacher_id=u.user_id
               WHERE b.course_id=%s
               ORDER BY b.start_date DESC""",
            (cid,)
        )
        fs = DB.fetch_all(
            'SELECT * FROM fee_structure WHERE course_id=%s ORDER BY fee_type',
            (cid,)
        )
        st = DB.fetch_one(
            """SELECT COUNT(DISTINCT e.student_id) AS total_students,
                      COALESCE(SUM(e.total_fee),0)               AS total_revenue,
                      COALESCE(SUM(e.paid_amount),0)             AS collected,
                      COALESCE(SUM(e.total_fee-e.paid_amount),0) AS pending
               FROM enrollments e
               JOIN batches b ON e.batch_id=b.batch_id
               WHERE b.course_id=%s AND e.status='active'""",
            (cid,)
        )
        return jsonify({
            'course':        row(c),
            'batches':       rows(b),
            'fee_structure': rows(fs),
            'stats':         row(st)
        }), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/courses/<int:cid>', methods=['PUT'])
@token_required
@admin_only
def update_course(cid):
    data = request.get_json(silent=True) or {}
    fields, params = [], []
    for f in ['course_code','course_name','description',
              'duration_months','fee','is_active']:
        if f in data:
            fields.append(f'{f}=%s')
            params.append(data[f])
    if not fields:
        return jsonify({'message': 'Nothing to update'}), 400
    try:
        params.append(cid)
        DB.execute(
            f"UPDATE courses SET {','.join(fields)} WHERE course_id=%s",
            tuple(params)
        )
        return jsonify({'message': 'Course updated'}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/courses/<int:cid>', methods=['DELETE'])
@token_required
@admin_only
def delete_course(cid):
    try:
        DB.execute(
            'UPDATE courses SET is_active=FALSE WHERE course_id=%s', (cid,)
        )
        return jsonify({'message': 'Course deactivated'}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


# ── Fee Structure ─────────────────────────────────────────────
@app.route('/api/fee-structure/<int:course_id>', methods=['GET'])
@token_required
def get_fees(course_id):
    try:
        return jsonify({'fee_structure': rows(DB.fetch_all(
            'SELECT * FROM fee_structure WHERE course_id=%s ORDER BY fee_type',
            (course_id,)
        ))}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/fee-structure', methods=['POST'])
@token_required
@admin_only
def add_fee():
    data = request.get_json(silent=True) or {}
    for f in ['course_id','fee_type','amount']:
        if not data.get(f):
            return jsonify({'message': f'{f} is required'}), 400
    try:
        fid = DB.execute(
            """INSERT INTO fee_structure
               (course_id,fee_type,amount,description,is_mandatory)
               VALUES(%s,%s,%s,%s,%s)""",
            (
                int(data['course_id']),
                data['fee_type'],
                float(data['amount']),
                data.get('description', ''),
                bool(data.get('is_mandatory', True))
            )
        )
        return jsonify({'message': 'Fee added', 'fee_id': fid}), 201
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/fee-structure/<int:fid>', methods=['PUT'])
@token_required
@admin_only
def update_fee(fid):
    data = request.get_json(silent=True) or {}
    fields, params = [], []
    for f in ['fee_type','amount','description','is_mandatory']:
        if f in data:
            fields.append(f'{f}=%s')
            params.append(data[f])
    if not fields:
        return jsonify({'message': 'Nothing to update'}), 400
    try:
        params.append(fid)
        DB.execute(
            f"UPDATE fee_structure SET {','.join(fields)} WHERE fee_id=%s",
            tuple(params)
        )
        return jsonify({'message': 'Fee updated'}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/fee-structure/<int:fid>', methods=['DELETE'])
@token_required
@admin_only
def delete_fee(fid):
    try:
        DB.execute('DELETE FROM fee_structure WHERE fee_id=%s', (fid,))
        return jsonify({'message': 'Fee deleted'}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


# ── Batches ───────────────────────────────────────────────────
@app.route('/api/batches', methods=['GET'])
@token_required
def get_batches():
    try:
        return jsonify({'batches': rows(DB.fetch_all(
            """SELECT b.*,c.course_name,c.fee AS course_fee,
                      u.full_name AS teacher_name,
                      (SELECT COUNT(*) FROM enrollments
                       WHERE batch_id=b.batch_id
                         AND status='active') AS enrolled_count
               FROM batches b
               LEFT JOIN courses c ON b.course_id=c.course_id
               LEFT JOIN users u   ON b.teacher_id=u.user_id
               ORDER BY b.created_at DESC"""
        ))}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/batches', methods=['POST'])
@token_required
@admin_only
def create_batch():
    data = request.get_json(silent=True) or {}
    for f in ['batch_name','course_id','start_date']:
        if not data.get(f):
            return jsonify({'message': f'{f} is required'}), 400
    try:
        bid = DB.execute(
            """INSERT INTO batches
               (batch_name,course_id,teacher_id,start_date,
                end_date,timing,max_students,status)
               VALUES(%s,%s,%s,%s,%s,%s,%s,%s)""",
            (
                data['batch_name'],
                int(data['course_id']),
                int(data['teacher_id']) if data.get('teacher_id') else None,
                data['start_date'],
                data.get('end_date') or None,
                data.get('timing', ''),
                int(data.get('max_students', 30)),
                data.get('status', 'upcoming')
            )
        )
        return jsonify({'message': 'Batch created', 'batch_id': bid}), 201
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/batches/<int:bid>', methods=['GET'])
@token_required
def get_batch(bid):
    try:
        b = DB.fetch_one(
            """SELECT b.*,c.course_name,c.fee,
                      u.full_name AS teacher_name,
                      (SELECT COUNT(*) FROM enrollments
                       WHERE batch_id=b.batch_id
                         AND status='active') AS enrolled_count
               FROM batches b
               LEFT JOIN courses c ON b.course_id=c.course_id
               LEFT JOIN users u   ON b.teacher_id=u.user_id
               WHERE b.batch_id=%s""",
            (bid,)
        )
        if b:
            return jsonify({'batch': row(b)}), 200
        return jsonify({'message': 'Not found'}), 404
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/batches/<int:bid>', methods=['PUT'])
@token_required
@admin_only
def update_batch(bid):
    data = request.get_json(silent=True) or {}
    fields, params = [], []
    for f in ['batch_name','teacher_id','start_date','end_date',
              'timing','max_students','status']:
        if f in data:
            fields.append(f'{f}=%s')
            params.append(data[f])
    if not fields:
        return jsonify({'message': 'Nothing to update'}), 400
    try:
        params.append(bid)
        DB.execute(
            f"UPDATE batches SET {','.join(fields)} WHERE batch_id=%s",
            tuple(params)
        )
        return jsonify({'message': 'Batch updated'}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/batches/<int:bid>/students', methods=['GET'])
@token_required
def batch_students(bid):
    try:
        return jsonify({'students': rows(DB.fetch_all(
            """SELECT u.user_id,u.full_name,u.email,u.phone,
                      e.enrollment_id,e.enrollment_date,e.status,
                      e.total_fee,e.paid_amount,
                      (e.total_fee-e.paid_amount) AS pending_amount
               FROM enrollments e
               JOIN users u ON e.student_id=u.user_id
               WHERE e.batch_id=%s
               ORDER BY u.full_name""",
            (bid,)
        ))}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


# ── Enrollments ───────────────────────────────────────────────
@app.route('/api/enrollments', methods=['GET'])
@token_required
def get_enrollments():
    sid = request.args.get('student_id')
    bid = request.args.get('batch_id')
    q   = """SELECT e.*,u.full_name AS student_name,u.email,u.phone,
                    b.batch_name,c.course_name,c.course_id
             FROM enrollments e
             JOIN users u   ON e.student_id=u.user_id
             JOIN batches b ON e.batch_id=b.batch_id
             JOIN courses c ON b.course_id=c.course_id
             WHERE 1=1"""
    params = []
    if sid: q += ' AND e.student_id=%s'; params.append(int(sid))
    if bid: q += ' AND e.batch_id=%s';   params.append(int(bid))
    q += ' ORDER BY e.enrollment_date DESC'
    try:
        return jsonify({
            'enrollments': rows(
                DB.fetch_all(q, tuple(params) if params else None)
            )
        }), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/enrollments', methods=['POST'])
@token_required
@admin_only
def create_enrollment():
    data = request.get_json(silent=True) or {}
    for f in ['student_id','batch_id','total_fee']:
        if not data.get(f):
            return jsonify({'message': f'{f} is required'}), 400
    try:
        if DB.fetch_one(
            'SELECT enrollment_id FROM enrollments WHERE student_id=%s AND batch_id=%s',
            (int(data['student_id']), int(data['batch_id']))
        ):
            return jsonify({'message': 'Student already enrolled in this batch'}), 400

        eid = DB.execute(
            """INSERT INTO enrollments
               (student_id,batch_id,enrollment_date,status,total_fee,paid_amount)
               VALUES(%s,%s,%s,'active',%s,%s)""",
            (
                int(data['student_id']),
                int(data['batch_id']),
                data.get('enrollment_date', today()),
                float(data['total_fee']),
                float(data.get('paid_amount', 0))
            )
        )
        return jsonify({'message': 'Enrolled successfully', 'enrollment_id': eid}), 201
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/enrollments/<int:eid>', methods=['PUT'])
@token_required
@admin_only
def update_enrollment(eid):
    data = request.get_json(silent=True) or {}
    fields, params = [], []
    for f in ['status','total_fee']:
        if f in data:
            fields.append(f'{f}=%s')
            params.append(data[f])
    if not fields:
        return jsonify({'message': 'Nothing to update'}), 400
    try:
        params.append(eid)
        DB.execute(
            f"UPDATE enrollments SET {','.join(fields)} WHERE enrollment_id=%s",
            tuple(params)
        )
        return jsonify({'message': 'Enrollment updated'}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


# ── Payments ──────────────────────────────────────────────────
@app.route('/api/payments', methods=['GET'])
@token_required
def get_payments():
    sid = request.args.get('student_id')
    eid = request.args.get('enrollment_id')
    q   = """SELECT p.*,u.full_name AS student_name,
                    b.batch_name,c.course_name,
                    cr.full_name AS created_by_name
             FROM payments p
             JOIN enrollments e ON p.enrollment_id=e.enrollment_id
             JOIN users u       ON e.student_id=u.user_id
             JOIN batches b     ON e.batch_id=b.batch_id
             JOIN courses c     ON b.course_id=c.course_id
             JOIN users cr      ON p.created_by=cr.user_id
             WHERE 1=1"""
    params = []
    if eid: q += ' AND p.enrollment_id=%s'; params.append(int(eid))
    if sid: q += ' AND e.student_id=%s';    params.append(int(sid))
    q += ' ORDER BY p.payment_date DESC'
    try:
        return jsonify({
            'payments': rows(
                DB.fetch_all(q, tuple(params) if params else None)
            )
        }), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/payments', methods=['POST'])
@token_required
@admin_only
def create_payment():
    data = request.get_json(silent=True) or {}
    for f in ['enrollment_id','amount','payment_method']:
        if not data.get(f):
            return jsonify({'message': f'{f} is required'}), 400
    try:
        pid = DB.execute(
            """INSERT INTO payments
               (enrollment_id,amount,payment_date,payment_method,
                transaction_id,remarks,created_by)
               VALUES(%s,%s,%s,%s,%s,%s,%s)""",
            (
                int(data['enrollment_id']),
                float(data['amount']),
                data.get('payment_date', today()),
                data['payment_method'],
                data.get('transaction_id', ''),
                data.get('remarks', ''),
                request.user['user_id']
            )
        )
        DB.execute(
            'UPDATE enrollments SET paid_amount=paid_amount+%s WHERE enrollment_id=%s',
            (float(data['amount']), int(data['enrollment_id']))
        )
        return jsonify({'message': 'Payment recorded', 'payment_id': pid}), 201
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/payments/pending', methods=['GET'])
@token_required
def pending_payments():
    try:
        return jsonify({'pending_payments': rows(DB.fetch_all(
            """SELECT e.enrollment_id,
                      u.full_name AS student_name,u.email,u.phone,
                      b.batch_name,c.course_name,
                      e.total_fee,e.paid_amount,
                      (e.total_fee-e.paid_amount) AS pending_amount,
                      e.enrollment_date
               FROM enrollments e
               JOIN users u   ON e.student_id=u.user_id
               JOIN batches b ON e.batch_id=b.batch_id
               JOIN courses c ON b.course_id=c.course_id
               WHERE e.total_fee > e.paid_amount
                 AND e.status='active'
               ORDER BY pending_amount DESC"""
        ))}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/payments/due-report', methods=['GET'])
@token_required
@admin_only
def due_report():
    try:
        data = DB.fetch_all(
            """SELECT u.full_name AS student_name,u.email,u.phone,
                      c.course_name,b.batch_name,
                      e.enrollment_date,e.total_fee,e.paid_amount,
                      (e.total_fee-e.paid_amount) AS due_amount,
                      DATEDIFF(CURDATE(),e.enrollment_date) AS days_since_enrollment,
                      (SELECT MAX(p.payment_date) FROM payments p
                       WHERE p.enrollment_id=e.enrollment_id) AS last_payment_date
               FROM enrollments e
               JOIN users u   ON e.student_id=u.user_id
               JOIN batches b ON e.batch_id=b.batch_id
               JOIN courses c ON b.course_id=c.course_id
               WHERE e.total_fee > e.paid_amount
                 AND e.status='active'
               ORDER BY due_amount DESC"""
        )
        return jsonify({
            'due_report': rows(data),
            'total_due':  sum(float(r.get('due_amount') or 0) for r in data)
        }), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


# ── Attendance ────────────────────────────────────────────────
@app.route('/api/attendance', methods=['GET'])
@token_required
def get_attendance():
    bid = request.args.get('batch_id')
    sid = request.args.get('student_id')
    dt  = request.args.get('date')
    q   = """SELECT a.*,u.full_name AS student_name,
                    b.batch_name,m.full_name AS marked_by_name
             FROM attendance a
             JOIN users u   ON a.student_id=u.user_id
             JOIN batches b ON a.batch_id=b.batch_id
             JOIN users m   ON a.marked_by=m.user_id
             WHERE 1=1"""
    params = []
    if bid: q += ' AND a.batch_id=%s';        params.append(int(bid))
    if sid: q += ' AND a.student_id=%s';      params.append(int(sid))
    if dt:  q += ' AND a.attendance_date=%s'; params.append(dt)
    q += ' ORDER BY a.attendance_date DESC,u.full_name'
    try:
        return jsonify({
            'attendance': rows(
                DB.fetch_all(q, tuple(params) if params else None)
            )
        }), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/attendance/mark', methods=['POST'])
@token_required
@staff_only
def mark_attendance():
    data = request.get_json(silent=True) or {}
    if not data.get('batch_id') or not data.get('attendance_date'):
        return jsonify({'message': 'batch_id and attendance_date required'}), 400
    success, errors = 0, []
    for rec in data.get('attendance_records', []):
        try:
            DB.execute(
                """INSERT INTO attendance
                   (batch_id,student_id,attendance_date,status,remarks,marked_by)
                   VALUES(%s,%s,%s,%s,%s,%s)
                   ON DUPLICATE KEY UPDATE
                     status=%s,remarks=%s,marked_by=%s""",
                (
                    int(data['batch_id']),
                    int(rec['student_id']),
                    data['attendance_date'],
                    rec['status'],
                    rec.get('remarks', ''),
                    request.user['user_id'],
                    rec['status'],
                    rec.get('remarks', ''),
                    request.user['user_id']
                )
            )
            success += 1
        except Exception as e:
            errors.append(str(e))
    return jsonify({
        'message': f'Marked {success} students',
        'errors':  errors
    }), 200


@app.route('/api/attendance/report', methods=['GET'])
@token_required
def attendance_report():
    bid = request.args.get('batch_id', type=int)
    sid = request.args.get('student_id', type=int)
    try:
        if sid:
            r = DB.fetch_one(
                """SELECT u.full_name AS student_name,
                          COUNT(*) AS total_days,
                          SUM(status='present') AS present_days,
                          SUM(status='absent')  AS absent_days,
                          SUM(status='late')    AS late_days,
                          SUM(status='leave')   AS leave_days,
                          ROUND(SUM(status='present')/COUNT(*)*100,2)
                              AS attendance_percentage
                   FROM attendance a
                   JOIN users u ON a.student_id=u.user_id
                   WHERE a.student_id=%s
                   GROUP BY a.student_id,u.full_name""",
                (sid,)
            )
            return jsonify({'report': row(r)}), 200

        if bid:
            rs = DB.fetch_all(
                """SELECT u.user_id,u.full_name AS student_name,
                          COUNT(*) AS total_days,
                          SUM(status='present') AS present_days,
                          SUM(status='absent')  AS absent_days,
                          SUM(status='late')    AS late_days,
                          ROUND(SUM(status='present')/COUNT(*)*100,2)
                              AS attendance_percentage
                   FROM attendance a
                   JOIN users u ON a.student_id=u.user_id
                   WHERE a.batch_id=%s
                   GROUP BY u.user_id,u.full_name
                   ORDER BY attendance_percentage DESC""",
                (bid,)
            )
            return jsonify({'report': rows(rs)}), 200

        return jsonify({'message': 'batch_id or student_id required'}), 400
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/attendance/student-summary/<int:sid>', methods=['GET'])
@token_required
def student_attendance_summary(sid):
    try:
        return jsonify({'summary': rows(DB.fetch_all(
            """SELECT b.batch_name,c.course_name,
                      COUNT(*) AS total_days,
                      SUM(status='present') AS present_days,
                      SUM(status='absent')  AS absent_days,
                      ROUND(SUM(status='present')/COUNT(*)*100,2) AS percentage
               FROM attendance a
               JOIN batches b ON a.batch_id=b.batch_id
               JOIN courses c ON b.course_id=c.course_id
               WHERE a.student_id=%s
               GROUP BY a.batch_id,b.batch_name,c.course_name""",
            (sid,)
        ))}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


# ── Exams ─────────────────────────────────────────────────────
@app.route('/api/exams', methods=['GET'])
@token_required
def get_exams():
    bid = request.args.get('batch_id')
    q   = """SELECT e.*,b.batch_name,c.course_name
             FROM exams e
             JOIN batches b ON e.batch_id=b.batch_id
             JOIN courses c ON b.course_id=c.course_id"""
    try:
        if bid:
            return jsonify({'exams': rows(DB.fetch_all(
                q + ' WHERE e.batch_id=%s ORDER BY e.exam_date DESC',
                (int(bid),)
            ))}), 200
        return jsonify({'exams': rows(DB.fetch_all(
            q + ' ORDER BY e.exam_date DESC'
        ))}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/exams', methods=['POST'])
@token_required
@staff_only
def create_exam():
    data = request.get_json(silent=True) or {}
    for f in ['batch_id','exam_name','exam_date','total_marks','passing_marks']:
        if not data.get(f):
            return jsonify({'message': f'{f} is required'}), 400
    try:
        eid = DB.execute(
            """INSERT INTO exams
               (batch_id,exam_name,exam_date,total_marks,passing_marks,duration_minutes)
               VALUES(%s,%s,%s,%s,%s,%s)""",
            (
                int(data['batch_id']),
                data['exam_name'],
                data['exam_date'],
                int(data['total_marks']),
                int(data['passing_marks']),
                int(data['duration_minutes']) if data.get('duration_minutes') else None
            )
        )
        return jsonify({'message': 'Exam created', 'exam_id': eid}), 201
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/exams/<int:eid>/results', methods=['GET'])
@token_required
def get_results(eid):
    try:
        return jsonify({'results': rows(DB.fetch_all(
            """SELECT r.*,u.full_name AS student_name,u.email,
                      ex.total_marks,ex.passing_marks
               FROM results r
               JOIN users u  ON r.student_id=u.user_id
               JOIN exams ex ON r.exam_id=ex.exam_id
               WHERE r.exam_id=%s
               ORDER BY r.marks_obtained DESC""",
            (eid,)
        ))}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/exams/<int:eid>/results', methods=['POST'])
@token_required
@staff_only
def add_results(eid):
    data    = request.get_json(silent=True) or {}
    total   = float(data.get('total_marks', 100))
    success, errors = 0, []
    for r in data.get('results', []):
        try:
            m = float(r['marks_obtained'])
            g = grade(m, total)
            DB.execute(
                """INSERT INTO results
                   (exam_id,student_id,marks_obtained,grade,remarks)
                   VALUES(%s,%s,%s,%s,%s)
                   ON DUPLICATE KEY UPDATE
                     marks_obtained=VALUES(marks_obtained),
                     grade=VALUES(grade),
                     remarks=VALUES(remarks)""",
                (eid, int(r['student_id']), m, g, r.get('remarks', ''))
            )
            success += 1
        except Exception as e:
            errors.append(str(e))
    return jsonify({'message': f'Saved {success} results', 'errors': errors}), 200


@app.route('/api/students/<int:sid>/results', methods=['GET'])
@token_required
def student_results(sid):
    try:
        return jsonify({'results': rows(DB.fetch_all(
            """SELECT r.*,e.exam_name,e.exam_date,
                      e.total_marks,e.passing_marks,
                      b.batch_name,c.course_name
               FROM results r
               JOIN exams e   ON r.exam_id=e.exam_id
               JOIN batches b ON e.batch_id=b.batch_id
               JOIN courses c ON b.course_id=c.course_id
               WHERE r.student_id=%s
               ORDER BY e.exam_date DESC""",
            (sid,)
        ))}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


# ── Certificates ──────────────────────────────────────────────
@app.route('/api/certificates', methods=['GET'])
@token_required
def get_certs():
    sid = request.args.get('student_id')
    try:
        q = """SELECT c.*,u.full_name AS student_name,u.email,co.course_name
               FROM certificates c
               JOIN users u    ON c.student_id=u.user_id
               JOIN courses co ON c.course_id=co.course_id"""
        if sid:
            return jsonify({'certificates': rows(DB.fetch_all(
                q + ' WHERE c.student_id=%s ORDER BY c.issue_date DESC',
                (int(sid),)
            ))}), 200
        return jsonify({'certificates': rows(DB.fetch_all(
            q + ' ORDER BY c.issue_date DESC'
        ))}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/certificates', methods=['POST'])
@token_required
@admin_only
def issue_cert():
    data = request.get_json(silent=True) or {}
    for f in ['student_id','course_id','grade']:
        if not data.get(f):
            return jsonify({'message': f'{f} is required'}), 400
    try:
        if DB.fetch_one(
            'SELECT certificate_id FROM certificates WHERE student_id=%s AND course_id=%s',
            (int(data['student_id']), int(data['course_id']))
        ):
            return jsonify({'message': 'Certificate already issued'}), 400

        cn = cert_no()
        DB.execute(
            """INSERT INTO certificates
               (student_id,course_id,certificate_number,issue_date,grade)
               VALUES(%s,%s,%s,%s,%s)""",
            (
                int(data['student_id']),
                int(data['course_id']),
                cn,
                data.get('issue_date', today()),
                data['grade']
            )
        )
        return jsonify({
            'message':            'Certificate issued',
            'certificate_number': cn
        }), 201
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/certificates/verify/<path:cn>', methods=['GET'])
def verify_cert(cn):
    try:
        r = DB.fetch_one(
            """SELECT c.*,u.full_name AS student_name,u.email,co.course_name
               FROM certificates c
               JOIN users u    ON c.student_id=u.user_id
               JOIN courses co ON c.course_id=co.course_id
               WHERE c.certificate_number=%s""",
            (cn,)
        )
        if r:
            return jsonify({'valid': True,  'certificate': row(r)}), 200
        return  jsonify({'valid': False, 'message': 'Not found'}), 404
    except Exception as e:
        return jsonify({'message': str(e)}), 500


# ── Dashboard ─────────────────────────────────────────────────
@app.route('/api/dashboard/stats', methods=['GET'])
@token_required
@admin_only
def dashboard_stats():
    try:
        def cnt(q):
            return (DB.fetch_one(q) or {}).get('c', 0)

        def sm(q):
            return float((DB.fetch_one(q) or {}).get('v', 0) or 0)

        return jsonify({'stats': {
            'total_students':
                cnt("SELECT COUNT(*) c FROM users WHERE role='student' AND is_active=TRUE"),
            'total_teachers':
                cnt("SELECT COUNT(*) c FROM users WHERE role='teacher' AND is_active=TRUE"),
            'total_courses':
                cnt("SELECT COUNT(*) c FROM courses WHERE is_active=TRUE"),
            'active_batches':
                cnt("SELECT COUNT(*) c FROM batches WHERE status='ongoing'"),
            'total_revenue':
                sm("SELECT COALESCE(SUM(amount),0) v FROM payments"),
            'pending_payments':
                sm("SELECT COALESCE(SUM(total_fee-paid_amount),0) v FROM enrollments WHERE status='active'"),
            'recent_enrollments':
                cnt("SELECT COUNT(*) c FROM enrollments WHERE enrollment_date>=DATE_SUB(CURDATE(),INTERVAL 7 DAY)"),
            'certificates_issued':
                cnt("SELECT COUNT(*) c FROM certificates"),
            'pending_salaries':
                sm("SELECT COALESCE(SUM(net_salary),0) v FROM salary_records WHERE payment_status='pending'"),
        }}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/dashboard/revenue-chart', methods=['GET'])
@token_required
@admin_only
def revenue_chart():
    try:
        return jsonify({'revenue_data': rows(DB.fetch_all(
            """SELECT DATE_FORMAT(payment_date,'%%Y-%%m') AS month,
                      SUM(amount) AS total
               FROM payments
               WHERE payment_date>=DATE_SUB(CURDATE(),INTERVAL 12 MONTH)
               GROUP BY DATE_FORMAT(payment_date,'%%Y-%%m')
               ORDER BY month"""
        ))}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


# ============================================================
#   START SERVER
# ============================================================
# ============================================================
#   BATCH 1 NEW ROUTES
# ============================================================

# ── Student Full Profile ──────────────────────────────────────
@app.route('/api/students/<int:sid>/profile', methods=['GET'])
@token_required
def student_profile(sid):
    try:
        # Basic info
        student = DB.fetch_one(
            """SELECT user_id, username, email, full_name,
                      phone, address, date_of_birth, gender,
                      is_active, created_at
               FROM users WHERE user_id=%s AND role='student'""",
            (sid,)
        )
        if not student:
            return jsonify({'message': 'Student not found'}), 404

        # Enrollments
        enrollments = DB.fetch_all(
            """SELECT e.*, b.batch_name, b.timing, b.start_date,
                      b.end_date, b.status as batch_status,
                      c.course_name, c.course_code, c.duration_months,
                      c.fee as course_fee
               FROM enrollments e
               JOIN batches b ON e.batch_id = b.batch_id
               JOIN courses c ON b.course_id = c.course_id
               WHERE e.student_id = %s
               ORDER BY e.enrollment_date DESC""",
            (sid,)
        )

        # Attendance summary per batch
        attendance = DB.fetch_all(
            """SELECT b.batch_name, c.course_name,
                      COUNT(*) as total_days,
                      SUM(status='present') as present_days,
                      SUM(status='absent')  as absent_days,
                      SUM(status='late')    as late_days,
                      ROUND(SUM(status='present')/COUNT(*)*100,1)
                          as percentage
               FROM attendance a
               JOIN batches b ON a.batch_id = b.batch_id
               JOIN courses c ON b.course_id = c.course_id
               WHERE a.student_id = %s
               GROUP BY a.batch_id, b.batch_name, c.course_name""",
            (sid,)
        )

        # Results
        results = DB.fetch_all(
            """SELECT r.*, e.exam_name, e.exam_date,
                      e.total_marks, e.passing_marks,
                      b.batch_name, c.course_name
               FROM results r
               JOIN exams e   ON r.exam_id   = e.exam_id
               JOIN batches b ON e.batch_id  = b.batch_id
               JOIN courses c ON b.course_id = c.course_id
               WHERE r.student_id = %s
               ORDER BY e.exam_date DESC""",
            (sid,)
        )

        # Payment history
        payments = DB.fetch_all(
            """SELECT p.*, b.batch_name, c.course_name
               FROM payments p
               JOIN enrollments e ON p.enrollment_id = e.enrollment_id
               JOIN batches b     ON e.batch_id = b.batch_id
               JOIN courses c     ON b.course_id = c.course_id
               WHERE e.student_id = %s
               ORDER BY p.payment_date DESC""",
            (sid,)
        )

        # Certificates
        certificates = DB.fetch_all(
            """SELECT c.*, co.course_name
               FROM certificates c
               JOIN courses co ON c.course_id = co.course_id
               WHERE c.student_id = %s
               ORDER BY c.issue_date DESC""",
            (sid,)
        )

        # Fee summary
        fee_summary = DB.fetch_one(
            """SELECT COALESCE(SUM(e.total_fee),0)   as total_fee,
                      COALESCE(SUM(e.paid_amount),0) as paid_amount,
                      COALESCE(SUM(e.total_fee - e.paid_amount),0) as pending
               FROM enrollments e
               WHERE e.student_id = %s AND e.status = 'active'""",
            (sid,)
        )

        return jsonify({
            'student':      row(student),
            'enrollments':  rows(enrollments),
            'attendance':   rows(attendance),
            'results':      rows(results),
            'payments':     rows(payments),
            'certificates': rows(certificates),
            'fee_summary':  row(fee_summary)
        }), 200

    except Exception as e:
        return jsonify({'message': str(e)}), 500


# ── Payment Receipt ───────────────────────────────────────────
@app.route('/api/payments/<int:pid>/receipt', methods=['GET'])
@token_required
def payment_receipt(pid):
    try:
        receipt = DB.fetch_one(
            """SELECT p.*,
                      u.full_name as student_name,
                      u.email as student_email,
                      u.phone as student_phone,
                      b.batch_name, c.course_name,
                      cr.full_name as received_by,
                      e.total_fee, e.paid_amount,
                      (e.total_fee - e.paid_amount) as balance
               FROM payments p
               JOIN enrollments e ON p.enrollment_id = e.enrollment_id
               JOIN users u       ON e.student_id = u.user_id
               JOIN batches b     ON e.batch_id = b.batch_id
               JOIN courses c     ON b.course_id = c.course_id
               JOIN users cr      ON p.created_by = cr.user_id
               WHERE p.payment_id = %s""",
            (pid,)
        )
        if not receipt:
            return jsonify({'message': 'Receipt not found'}), 404

        return jsonify({'receipt': row(receipt)}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


# ── Notices ───────────────────────────────────────────────────
@app.route('/api/notices', methods=['GET'])
@token_required
def get_notices():
    try:
        category = request.args.get('category')
        q = """SELECT n.*, u.full_name as created_by_name
               FROM notices n
               JOIN users u ON n.created_by = u.user_id
               WHERE n.is_active = TRUE"""
        params = []
        if category and category != 'all':
            q += ' AND n.category = %s'
            params.append(category)
        q += ' ORDER BY n.is_pinned DESC, n.created_at DESC'

        result = DB.fetch_all(q, tuple(params) if params else None)
        return jsonify({'notices': rows(result)}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/notices', methods=['POST'])
@token_required
@admin_only
def create_notice():
    data = request.get_json(silent=True) or {}
    for f in ['title', 'content', 'category']:
        if not data.get(f):
            return jsonify({'message': f'{f} is required'}), 400
    try:
        nid = DB.execute(
            """INSERT INTO notices
               (title, content, category, is_pinned,
                expiry_date, created_by)
               VALUES(%s,%s,%s,%s,%s,%s)""",
            (
                data['title'],
                data['content'],
                data['category'],
                bool(data.get('is_pinned', False)),
                data.get('expiry_date') or None,
                request.user['user_id']
            )
        )
        return jsonify({'message': 'Notice created', 'notice_id': nid}), 201
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/notices/<int:nid>', methods=['PUT'])
@token_required
@admin_only
def update_notice(nid):
    data = request.get_json(silent=True) or {}
    fields, params = [], []
    for f in ['title','content','category','is_pinned','expiry_date','is_active']:
        if f in data:
            fields.append(f'{f}=%s')
            params.append(data[f])
    if not fields:
        return jsonify({'message': 'Nothing to update'}), 400
    try:
        params.append(nid)
        DB.execute(
            f"UPDATE notices SET {','.join(fields)} WHERE notice_id=%s",
            tuple(params)
        )
        return jsonify({'message': 'Notice updated'}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/notices/<int:nid>', methods=['DELETE'])
@token_required
@admin_only
def delete_notice(nid):
    try:
        DB.execute(
            'UPDATE notices SET is_active=FALSE WHERE notice_id=%s', (nid,)
        )
        return jsonify({'message': 'Notice deleted'}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


# ── Timetable ─────────────────────────────────────────────────
@app.route('/api/timetable/<int:batch_id>', methods=['GET'])
@token_required
def get_timetable(batch_id):
    try:
        slots = DB.fetch_all(
            """SELECT t.*, u.full_name as teacher_name
               FROM timetable t
               LEFT JOIN users u ON t.teacher_id = u.user_id
               WHERE t.batch_id = %s
               ORDER BY FIELD(t.day_of_week,
                 'Monday','Tuesday','Wednesday',
                 'Thursday','Friday','Saturday','Sunday'),
               t.start_time""",
            (batch_id,)
        )
        return jsonify({'timetable': rows(slots)}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/timetable', methods=['POST'])
@token_required
@admin_only
def create_timetable_slot():
    data = request.get_json(silent=True) or {}
    for f in ['batch_id','day_of_week','start_time','end_time','subject']:
        if not data.get(f):
            return jsonify({'message': f'{f} is required'}), 400
    try:
        tid = DB.execute(
            """INSERT INTO timetable
               (batch_id, day_of_week, start_time, end_time,
                subject, teacher_id, room)
               VALUES(%s,%s,%s,%s,%s,%s,%s)""",
            (
                int(data['batch_id']),
                data['day_of_week'],
                data['start_time'],
                data['end_time'],
                data['subject'],
                int(data['teacher_id']) if data.get('teacher_id') else None,
                data.get('room', '')
            )
        )
        return jsonify({'message': 'Slot added', 'timetable_id': tid}), 201
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/timetable/<int:tid>', methods=['DELETE'])
@token_required
@admin_only
def delete_timetable_slot(tid):
    try:
        DB.execute('DELETE FROM timetable WHERE timetable_id=%s', (tid,))
        return jsonify({'message': 'Slot deleted'}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


# ── Enquiries ─────────────────────────────────────────────────
@app.route('/api/enquiries', methods=['GET'])
@token_required
@admin_only
def get_enquiries():
    try:
        status = request.args.get('status')
        q = 'SELECT * FROM enquiries WHERE 1=1'
        params = []
        if status:
            q += ' AND status=%s'
            params.append(status)
        q += ' ORDER BY created_at DESC'
        result = DB.fetch_all(q, tuple(params) if params else None)
        return jsonify({'enquiries': rows(result)}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/enquiries', methods=['POST'])
@token_required
@admin_only
def create_enquiry():
    data = request.get_json(silent=True) or {}
    for f in ['name','phone','course_interest']:
        if not data.get(f):
            return jsonify({'message': f'{f} is required'}), 400
    try:
        eid = DB.execute(
            """INSERT INTO enquiries
               (name, phone, email, course_interest,
                source, notes, status, follow_up_date)
               VALUES(%s,%s,%s,%s,%s,%s,'new',%s)""",
            (
                data['name'],
                data['phone'],
                data.get('email', ''),
                data['course_interest'],
                data.get('source', 'walk-in'),
                data.get('notes', ''),
                data.get('follow_up_date') or None
            )
        )
        return jsonify({'message': 'Enquiry logged', 'enquiry_id': eid}), 201
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/enquiries/<int:eid>', methods=['PUT'])
@token_required
@admin_only
def update_enquiry(eid):
    data = request.get_json(silent=True) or {}
    fields, params = [], []
    for f in ['status','notes','follow_up_date','course_interest']:
        if f in data:
            fields.append(f'{f}=%s')
            params.append(data[f])
    if not fields:
        return jsonify({'message': 'Nothing to update'}), 400
    try:
        params.append(eid)
        DB.execute(
            f"UPDATE enquiries SET {','.join(fields)} WHERE enquiry_id=%s",
            tuple(params)
        )
        return jsonify({'message': 'Enquiry updated'}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


# ── Institute Settings ────────────────────────────────────────
@app.route('/api/settings', methods=['GET'])
@token_required
def get_settings():
    try:
        settings = DB.fetch_all('SELECT * FROM institute_settings')
        result = {s['setting_key']: s['setting_value'] for s in (settings or [])}
        return jsonify({'settings': result}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/settings', methods=['PUT'])
@token_required
@admin_only
def update_settings():
    data = request.get_json(silent=True) or {}
    try:
        for key, value in data.items():
            existing = DB.fetch_one(
                'SELECT id FROM institute_settings WHERE setting_key=%s', (key,)
            )
            if existing:
                DB.execute(
                    'UPDATE institute_settings SET setting_value=%s WHERE setting_key=%s',
                    (str(value), key)
                )
            else:
                DB.execute(
                    'INSERT INTO institute_settings (setting_key, setting_value) VALUES(%s,%s)',
                    (key, str(value))
                )
        return jsonify({'message': 'Settings saved'}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


# ── Analytics ─────────────────────────────────────────────────
@app.route('/api/analytics/enrollment-trend', methods=['GET'])
@token_required
@admin_only
def enrollment_trend():
    try:
        data = DB.fetch_all(
            """SELECT DATE_FORMAT(enrollment_date,'%%Y-%%m') as month,
                      COUNT(*) as total
               FROM enrollments
               WHERE enrollment_date >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
               GROUP BY DATE_FORMAT(enrollment_date,'%%Y-%%m')
               ORDER BY month"""
        )
        return jsonify({'trend': rows(data)}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/analytics/course-revenue', methods=['GET'])
@token_required
@admin_only
def course_revenue():
    try:
        data = DB.fetch_all(
            """SELECT c.course_name,
                      COUNT(DISTINCT e.student_id) as students,
                      COALESCE(SUM(e.total_fee),0)   as total_fee,
                      COALESCE(SUM(e.paid_amount),0) as collected,
                      COALESCE(SUM(e.total_fee-e.paid_amount),0) as pending
               FROM courses c
               LEFT JOIN batches b     ON c.course_id = b.course_id
               LEFT JOIN enrollments e ON b.batch_id  = e.batch_id
                         AND e.status = 'active'
               WHERE c.is_active = TRUE
               GROUP BY c.course_id, c.course_name
               ORDER BY collected DESC"""
        )
        return jsonify({'course_revenue': rows(data)}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


@app.route('/api/analytics/teacher-performance', methods=['GET'])
@token_required
@admin_only
def teacher_performance():
    try:
        data = DB.fetch_all(
            """SELECT u.full_name as teacher_name,
                      COUNT(DISTINCT b.batch_id) as total_batches,
                      COUNT(DISTINCT e.student_id) as total_students,
                      ROUND(AVG(r.marks_obtained),1) as avg_marks
               FROM users u
               LEFT JOIN batches b     ON u.user_id = b.teacher_id
               LEFT JOIN enrollments e ON b.batch_id = e.batch_id
               LEFT JOIN exams ex      ON b.batch_id = ex.batch_id
               LEFT JOIN results r     ON ex.exam_id = r.exam_id
               WHERE u.role = 'teacher' AND u.is_active = TRUE
               GROUP BY u.user_id, u.full_name
               ORDER BY total_students DESC"""
        )
        return jsonify({'performance': rows(data)}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500


# ── Audit Log ─────────────────────────────────────────────────
@app.route('/api/audit-log', methods=['GET'])
@token_required
@admin_only
def get_audit_log():
    try:
        logs = DB.fetch_all(
            """SELECT al.*, u.full_name as user_name
               FROM audit_log al
               JOIN users u ON al.user_id = u.user_id
               ORDER BY al.created_at DESC
               LIMIT 200"""
        )
        return jsonify({'logs': rows(logs)}), 200
    except Exception as e:
        return jsonify({'message': str(e)}), 500
if __name__ == '__main__':
    print()
    print('=' * 55)
    print('  ICE Computer Institute - Backend API')
    print('  URL    ->  http://localhost:5000')
    print('  Health ->  http://localhost:5000/api/health')
    print('  Init   ->  http://localhost:5000/api/init')
    print('=' * 55)
    print()
    app.run(
        debug=True,
        host='0.0.0.0',
        port=5000
    )