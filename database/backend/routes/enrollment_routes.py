from flask import Blueprint, request, jsonify
from auth import token_required, role_required
from database import Database
from datetime import datetime

enrollment_bp = Blueprint('enrollments', __name__)
db = Database()
db.connect()

@enrollment_bp.route('/api/enrollments', methods=['GET'])
@token_required
def get_enrollments():
    student_id = request.args.get('student_id')
    batch_id = request.args.get('batch_id')
    
    query = """
        SELECT e.*, u.full_name as student_name, u.email, u.phone,
               b.batch_name, c.course_name
        FROM enrollments e
        JOIN users u ON e.student_id = u.user_id
        JOIN batches b ON e.batch_id = b.batch_id
        JOIN courses c ON b.course_id = c.course_id
        WHERE 1=1
    """
    params = []
    
    if student_id:
        query += " AND e.student_id = %s"
        params.append(student_id)
    
    if batch_id:
        query += " AND e.batch_id = %s"
        params.append(batch_id)
    
    query += " ORDER BY e.enrollment_date DESC"
    
    enrollments = db.fetch_all(query, tuple(params) if params else None)
    return jsonify({'enrollments': enrollments}), 200

@enrollment_bp.route('/api/enrollments', methods=['POST'])
@token_required
@role_required(['admin'])
def create_enrollment():
    data = request.get_json()
    
    required_fields = ['student_id', 'batch_id', 'total_fee']
    for field in required_fields:
        if field not in data:
            return jsonify({'message': f'{field} is required'}), 400
    
    # Check if student is already enrolled in this batch
    existing = db.fetch_one(
        "SELECT * FROM enrollments WHERE student_id = %s AND batch_id = %s",
        (data['student_id'], data['batch_id'])
    )
    
    if existing:
        return jsonify({'message': 'Student already enrolled in this batch'}), 400
    
    # Check batch capacity
    batch_info = db.fetch_one("""
        SELECT b.max_students, COUNT(e.enrollment_id) as current_students
        FROM batches b
        LEFT JOIN enrollments e ON b.batch_id = e.batch_id AND e.status = 'active'
        WHERE b.batch_id = %s
        GROUP BY b.batch_id, b.max_students
    """, (data['batch_id'],))
    
    if batch_info and batch_info['current_students'] >= batch_info['max_students']:
        return jsonify({'message': 'Batch is full'}), 400
    
    query = """
        INSERT INTO enrollments (student_id, batch_id, enrollment_date, status, total_fee, paid_amount)
        VALUES (%s, %s, %s, %s, %s, %s)
    """
    
    params = (
        data['student_id'],
        data['batch_id'],
        data.get('enrollment_date', datetime.now().date()),
        'active',
        data['total_fee'],
        data.get('paid_amount', 0)
    )
    
    cursor = db.execute_query(query, params)
    
    if cursor:
        return jsonify({
            'message': 'Enrollment created successfully',
            'enrollment_id': cursor.lastrowid
        }), 201
    else:
        return jsonify({'message': 'Failed to create enrollment'}), 500

@enrollment_bp.route('/api/enrollments/<int:enrollment_id>', methods=['PUT'])
@token_required
@role_required(['admin'])
def update_enrollment(enrollment_id):
    data = request.get_json()
    
    update_fields = []
    params = []
    
    allowed_fields = ['status', 'total_fee']
    
    for field in allowed_fields:
        if field in data:
            update_fields.append(f"{field} = %s")
            params.append(data[field])
    
    if not update_fields:
        return jsonify({'message': 'No fields to update'}), 400
    
    params.append(enrollment_id)
    query = f"UPDATE enrollments SET {', '.join(update_fields)} WHERE enrollment_id = %s"
    
    cursor = db.execute_query(query, tuple(params))
    
    if cursor:
        return jsonify({'message': 'Enrollment updated successfully'}), 200
    else:
        return jsonify({'message': 'Failed to update enrollment'}), 500