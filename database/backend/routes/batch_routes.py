from flask import Blueprint, request, jsonify
from auth import token_required, role_required
from database import Database

batch_bp = Blueprint('batches', __name__)
db = Database()
db.connect()

@batch_bp.route('/api/batches', methods=['GET'])
@token_required
def get_batches():
    batches = db.fetch_all("""
        SELECT b.*, c.course_name, u.full_name as teacher_name
        FROM batches b
        LEFT JOIN courses c ON b.course_id = c.course_id
        LEFT JOIN users u ON b.teacher_id = u.user_id
        ORDER BY b.created_at DESC
    """)
    return jsonify({'batches': batches}), 200

@batch_bp.route('/api/batches', methods=['POST'])
@token_required
@role_required(['admin'])
def create_batch():
    data = request.get_json()
    
    required_fields = ['batch_name', 'course_id', 'start_date', 'timing']
    for field in required_fields:
        if field not in data:
            return jsonify({'message': f'{field} is required'}), 400
    
    query = """
        INSERT INTO batches (batch_name, course_id, teacher_id, start_date, end_date, timing, max_students, status)
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
    """
    
    params = (
        data['batch_name'],
        data['course_id'],
        data.get('teacher_id'),
        data['start_date'],
        data.get('end_date'),
        data['timing'],
        data.get('max_students', 30),
        data.get('status', 'upcoming')
    )
    
    cursor = db.execute_query(query, params)
    
    if cursor:
        return jsonify({
            'message': 'Batch created successfully',
            'batch_id': cursor.lastrowid
        }), 201
    else:
        return jsonify({'message': 'Failed to create batch'}), 500

@batch_bp.route('/api/batches/<int:batch_id>', methods=['GET'])
@token_required
def get_batch(batch_id):
    batch = db.fetch_one("""
        SELECT b.*, c.course_name, c.fee, u.full_name as teacher_name,
        (SELECT COUNT(*) FROM enrollments WHERE batch_id = b.batch_id AND status = 'active') as enrolled_students
        FROM batches b
        LEFT JOIN courses c ON b.course_id = c.course_id
        LEFT JOIN users u ON b.teacher_id = u.user_id
        WHERE b.batch_id = %s
    """, (batch_id,))
    
    if batch:
        return jsonify({'batch': batch}), 200
    else:
        return jsonify({'message': 'Batch not found'}), 404

@batch_bp.route('/api/batches/<int:batch_id>', methods=['PUT'])
@token_required
@role_required(['admin'])
def update_batch(batch_id):
    data = request.get_json()
    
    update_fields = []
    params = []
    
    allowed_fields = ['batch_name', 'teacher_id', 'start_date', 'end_date', 'timing', 'max_students', 'status']
    
    for field in allowed_fields:
        if field in data:
            update_fields.append(f"{field} = %s")
            params.append(data[field])
    
    if not update_fields:
        return jsonify({'message': 'No fields to update'}), 400
    
    params.append(batch_id)
    query = f"UPDATE batches SET {', '.join(update_fields)} WHERE batch_id = %s"
    
    cursor = db.execute_query(query, tuple(params))
    
    if cursor:
        return jsonify({'message': 'Batch updated successfully'}), 200
    else:
        return jsonify({'message': 'Failed to update batch'}), 500

@batch_bp.route('/api/batches/<int:batch_id>/students', methods=['GET'])
@token_required
def get_batch_students(batch_id):
    students = db.fetch_all("""
        SELECT u.user_id, u.full_name, u.email, u.phone, 
               e.enrollment_id, e.enrollment_date, e.status, 
               e.total_fee, e.paid_amount, (e.total_fee - e.paid_amount) as pending_amount
        FROM enrollments e
        JOIN users u ON e.student_id = u.user_id
        WHERE e.batch_id = %s
        ORDER BY e.enrollment_date DESC
    """, (batch_id,))
    
    return jsonify({'students': students}), 200