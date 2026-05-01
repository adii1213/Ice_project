from flask import Blueprint, request, jsonify
from auth import token_required, role_required
from database import Database

exam_bp = Blueprint('exams', __name__)
db = Database()
db.connect()

@exam_bp.route('/api/exams', methods=['GET'])
@token_required
def get_exams():
    batch_id = request.args.get('batch_id')
    
    if batch_id:
        exams = db.fetch_all("""
            SELECT e.*, b.batch_name, c.course_name
            FROM exams e
            JOIN batches b ON e.batch_id = b.batch_id
            JOIN courses c ON b.course_id = c.course_id
            WHERE e.batch_id = %s
            ORDER BY e.exam_date DESC
        """, (batch_id,))
    else:
        exams = db.fetch_all("""
            SELECT e.*, b.batch_name, c.course_name
            FROM exams e
            JOIN batches b ON e.batch_id = b.batch_id
            JOIN courses c ON b.course_id = c.course_id
            ORDER BY e.exam_date DESC
        """)
    
    return jsonify({'exams': exams}), 200

@exam_bp.route('/api/exams', methods=['POST'])
@token_required
@role_required(['admin', 'teacher'])
def create_exam():
    data = request.get_json()
    
    required_fields = ['batch_id', 'exam_name', 'exam_date', 'total_marks', 'passing_marks']
    for field in required_fields:
        if field not in data:
            return jsonify({'message': f'{field} is required'}), 400
    
    query = """
        INSERT INTO exams (batch_id, exam_name, exam_date, total_marks, passing_marks, duration_minutes)
        VALUES (%s, %s, %s, %s, %s, %s)
    """
    
    params = (
        data['batch_id'],
        data['exam_name'],
        data['exam_date'],
        data['total_marks'],
        data['passing_marks'],
        data.get('duration_minutes')
    )
    
    cursor = db.execute_query(query, params)
    
    if cursor:
        return jsonify({
            'message': 'Exam created successfully',
            'exam_id': cursor.lastrowid
        }), 201
    else:
        return jsonify({'message': 'Failed to create exam'}), 500

@exam_bp.route('/api/exams/<int:exam_id>/results', methods=['GET'])
@token_required
def get_exam_results(exam_id):
    results = db.fetch_all("""
        SELECT r.*, u.full_name as student_name, u.email, e.total_marks, e.passing_marks
        FROM results r
        JOIN users u ON r.student_id = u.user_id
        JOIN exams e ON r.exam_id = e.exam_id
        WHERE r.exam_id = %s
        ORDER BY r.marks_obtained DESC
    """, (exam_id,))
    
    return jsonify({'results': results}), 200

@exam_bp.route('/api/exams/<int:exam_id>/results', methods=['POST'])
@token_required
@role_required(['admin', 'teacher'])
def add_exam_results(exam_id):
    data = request.get_json()
    
    if 'results' not in data:
        return jsonify({'message': 'results array required'}), 400
    
    success_count = 0
    errors = []
    
    for result in data['results']:
        # Calculate grade
        grade = calculate_grade(result['marks_obtained'], data.get('total_marks', 100))
        
        query = """
            INSERT INTO results (exam_id, student_id, marks_obtained, grade, remarks)
            VALUES (%s, %s, %s, %s, %s)
            ON DUPLICATE KEY UPDATE marks_obtained = %s, grade = %s, remarks = %s
        """
        
        params = (
            exam_id,
            result['student_id'],
            result['marks_obtained'],
            grade,
            result.get('remarks'),
            result['marks_obtained'],
            grade,
            result.get('remarks')
        )
        
        cursor = db.execute_query(query, params)
        
        if cursor:
            success_count += 1
        else:
            errors.append(f"Failed for student_id: {result['student_id']}")
    
    return jsonify({
        'message': f'Results added for {success_count} students',
        'errors': errors
    }), 200 if not errors else 207

def calculate_grade(marks, total_marks):
    percentage = (marks / total_marks) * 100
    
    if percentage >= 90:
        return 'A+'
    elif percentage >= 80:
        return 'A'
    elif percentage >= 70:
        return 'B+'
    elif percentage >= 60:
        return 'B'
    elif percentage >= 50:
        return 'C'
    elif percentage >= 40:
        return 'D'
    else:
        return 'F'

@exam_bp.route('/api/students/<int:student_id>/results', methods=['GET'])
@token_required
def get_student_results(student_id):
    results = db.fetch_all("""
        SELECT r.*, e.exam_name, e.exam_date, e.total_marks, e.passing_marks,
               b.batch_name, c.course_name
        FROM results r
        JOIN exams e ON r.exam_id = e.exam_id
        JOIN batches b ON e.batch_id = b.batch_id
        JOIN courses c ON b.course_id = c.course_id
        WHERE r.student_id = %s
        ORDER BY e.exam_date DESC
    """, (student_id,))
    
    return jsonify({'results': results}), 200