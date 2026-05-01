from flask import Blueprint, request, jsonify
from auth import token_required, role_required
from database import Database
from datetime import datetime

payment_bp = Blueprint('payments', __name__)
db = Database()
db.connect()

@payment_bp.route('/api/payments', methods=['GET'])
@token_required
def get_payments():
    enrollment_id = request.args.get('enrollment_id')
    student_id = request.args.get('student_id')
    
    query = """
        SELECT p.*, e.student_id, u.full_name as student_name, 
               b.batch_name, c.course_name, creator.full_name as created_by_name
        FROM payments p
        JOIN enrollments e ON p.enrollment_id = e.enrollment_id
        JOIN users u ON e.student_id = u.user_id
        JOIN batches b ON e.batch_id = b.batch_id
        JOIN courses c ON b.course_id = c.course_id
        JOIN users creator ON p.created_by = creator.user_id
        WHERE 1=1
    """
    params = []
    
    if enrollment_id:
        query += " AND p.enrollment_id = %s"
        params.append(enrollment_id)
    
    if student_id:
        query += " AND e.student_id = %s"
        params.append(student_id)
    
    query += " ORDER BY p.payment_date DESC"
    
    payments = db.fetch_all(query, tuple(params) if params else None)
    return jsonify({'payments': payments}), 200

@payment_bp.route('/api/payments', methods=['POST'])
@token_required
@role_required(['admin'])
def create_payment():
    data = request.get_json()
    
    required_fields = ['enrollment_id', 'amount', 'payment_method']
    for field in required_fields:
        if field not in data:
            return jsonify({'message': f'{field} is required'}), 400
    
    # Insert payment
    query = """
        INSERT INTO payments (enrollment_id, amount, payment_date, payment_method, transaction_id, remarks, created_by)
        VALUES (%s, %s, %s, %s, %s, %s, %s)
    """
    
    params = (
        data['enrollment_id'],
        data['amount'],
        data.get('payment_date', datetime.now().date()),
        data['payment_method'],
        data.get('transaction_id'),
        data.get('remarks'),
        request.user['user_id']
    )
    
    cursor = db.execute_query(query, params)
    
    if cursor:
        # Update paid amount in enrollment
        db.execute_query(
            "UPDATE enrollments SET paid_amount = paid_amount + %s WHERE enrollment_id = %s",
            (data['amount'], data['enrollment_id'])
        )
        
        return jsonify({
            'message': 'Payment recorded successfully',
            'payment_id': cursor.lastrowid
        }), 201
    else:
        return jsonify({'message': 'Failed to record payment'}), 500

@payment_bp.route('/api/payments/pending', methods=['GET'])
@token_required
@role_required(['admin'])
def get_pending_payments():
    pending = db.fetch_all("""
        SELECT e.enrollment_id, u.full_name as student_name, u.email, u.phone,
               b.batch_name, c.course_name, e.total_fee, e.paid_amount,
               (e.total_fee - e.paid_amount) as pending_amount,
               e.enrollment_date
        FROM enrollments e
        JOIN users u ON e.student_id = u.user_id
        JOIN batches b ON e.batch_id = b.batch_id
        JOIN courses c ON b.course_id = c.course_id
        WHERE e.total_fee > e.paid_amount AND e.status = 'active'
        ORDER BY e.enrollment_date ASC
    """)
    
    return jsonify({'pending_payments': pending}), 200