from flask import Blueprint, request, jsonify
from auth import token_required, role_required
from database import Database
from datetime import datetime
import random
import string

certificate_bp = Blueprint('certificates', __name__)
db = Database()
db.connect()

def generate_certificate_number():
    year = datetime.now().year
    random_part = ''.join(random.choices(string.digits, k=6))
    return f"ICE/{year}/{random_part}"

@certificate_bp.route('/api/certificates', methods=['GET'])
@token_required
def get_certificates():
    student_id = request.args.get('student_id')
    
    if student_id:
        certificates = db.fetch_all("""
            SELECT c.*, u.full_name as student_name, u.email, co.course_name
            FROM certificates c
            JOIN users u ON c.student_id = u.user_id
            JOIN courses co ON c.course_id = co.course_id
            WHERE c.student_id = %s
            ORDER BY c.issue_date DESC
        """, (student_id,))
    else:
        certificates = db.fetch_all("""
            SELECT c.*, u.full_name as student_name, u.email, co.course_name
            FROM certificates c
            JOIN users u ON c.student_id = u.user_id
            JOIN courses co ON c.course_id = co.course_id
            ORDER BY c.issue_date DESC
        """)
    
    return jsonify({'certificates': certificates}), 200

@certificate_bp.route('/api/certificates', methods=['POST'])
@token_required
@role_required(['admin'])
def issue_certificate():
    data = request.get_json()
    
    required_fields = ['student_id', 'course_id', 'grade']
    for field in required_fields:
        if field not in data:
            return jsonify({'message': f'{field} is required'}), 400
    
    # Check if certificate already exists
    existing = db.fetch_one(
        "SELECT * FROM certificates WHERE student_id = %s AND course_id = %s",
        (data['student_id'], data['course_id'])
    )
    
    if existing:
        return jsonify({'message': 'Certificate already issued for this course'}), 400
    
    certificate_number = generate_certificate_number()
    
    query = """
        INSERT INTO certificates (student_id, course_id, certificate_number, issue_date, grade)
        VALUES (%s, %s, %s, %s, %s)
    """
    
    params = (
        data['student_id'],
        data['course_id'],
        certificate_number,
        data.get('issue_date', datetime.now().date()),
        data['grade']
    )
    
    cursor = db.execute_query(query, params)
    
    if cursor:
        return jsonify({
            'message': 'Certificate issued successfully',
            'certificate_id': cursor.lastrowid,
            'certificate_number': certificate_number
        }), 201
    else:
        return jsonify({'message': 'Failed to issue certificate'}), 500

@certificate_bp.route('/api/certificates/verify/<certificate_number>', methods=['GET'])
def verify_certificate(certificate_number):
    certificate = db.fetch_one("""
        SELECT c.*, u.full_name as student_name, u.email, co.course_name, co.duration_months
        FROM certificates c
        JOIN users u ON c.student_id = u.user_id
        JOIN courses co ON c.course_id = co.course_id
        WHERE c.certificate_number = %s
    """, (certificate_number,))
    
    if certificate:
        return jsonify({
            'valid': True,
            'certificate': certificate
        }), 200
    else:
        return jsonify({
            'valid': False,
            'message': 'Certificate not found'
        }), 404