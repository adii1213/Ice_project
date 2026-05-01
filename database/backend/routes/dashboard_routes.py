from flask import Blueprint, jsonify
from auth import token_required, role_required
from database import Database

dashboard_bp = Blueprint('dashboard', __name__)
db = Database()
db.connect()

@dashboard_bp.route('/api/dashboard/stats', methods=['GET'])
@token_required
@role_required(['admin'])
def get_dashboard_stats():
    stats = {}
    
    # Total students
    result = db.fetch_one("SELECT COUNT(*) as count FROM users WHERE role = 'student' AND is_active = TRUE")
    stats['total_students'] = result['count'] if result else 0
    
    # Total teachers
    result = db.fetch_one("SELECT COUNT(*) as count FROM users WHERE role = 'teacher' AND is_active = TRUE")
    stats['total_teachers'] = result['count'] if result else 0
    
    # Total courses
    result = db.fetch_one("SELECT COUNT(*) as count FROM courses WHERE is_active = TRUE")
    stats['total_courses'] = result['count'] if result else 0
    
    # Active batches
    result = db.fetch_one("SELECT COUNT(*) as count FROM batches WHERE status = 'ongoing'")
    stats['active_batches'] = result['count'] if result else 0
    
    # Total revenue
    result = db.fetch_one("SELECT SUM(amount) as total FROM payments")
    stats['total_revenue'] = float(result['total']) if result and result['total'] else 0
    
    # Pending payments
    result = db.fetch_one("SELECT SUM(total_fee - paid_amount) as pending FROM enrollments WHERE status = 'active'")
    stats['pending_payments'] = float(result['pending']) if result and result['pending'] else 0
    
    # Recent enrollments (last 7 days)
    result = db.fetch_one("""
        SELECT COUNT(*) as count FROM enrollments 
        WHERE enrollment_date >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
    """)
    stats['recent_enrollments'] = result['count'] if result else 0
    
    # Certificates issued
    result = db.fetch_one("SELECT COUNT(*) as count FROM certificates")
    stats['certificates_issued'] = result['count'] if result else 0
    
    return jsonify({'stats': stats}), 200

@dashboard_bp.route('/api/dashboard/recent-activities', methods=['GET'])
@token_required
@role_required(['admin'])
def get_recent_activities():
    activities = []
    
    # Recent enrollments
    enrollments = db.fetch_all("""
        SELECT e.enrollment_date as date, u.full_name as student_name, 
               b.batch_name, c.course_name, 'enrollment' as type
        FROM enrollments e
        JOIN users u ON e.student_id = u.user_id
        JOIN batches b ON e.batch_id = b.batch_id
        JOIN courses c ON b.course_id = c.course_id
        ORDER BY e.enrollment_date DESC
        LIMIT 5
    """)
    
    # Recent payments
    payments = db.fetch_all("""
        SELECT p.payment_date as date, u.full_name as student_name, 
               p.amount, 'payment' as type
        FROM payments p
        JOIN enrollments e ON p.enrollment_id = e.enrollment_id
        JOIN users u ON e.student_id = u.user_id
        ORDER BY p.payment_date DESC
        LIMIT 5
    """)
    
    # Recent certificates
    certificates = db.fetch_all("""
        SELECT c.issue_date as date, u.full_name as student_name, 
               co.course_name, c.certificate_number, 'certificate' as type
        FROM certificates c
        JOIN users u ON c.student_id = u.user_id
        JOIN courses co ON c.course_id = co.course_id
        ORDER BY c.issue_date DESC
        LIMIT 5
    """)
    
    activities = enrollments + payments + certificates
    activities.sort(key=lambda x: x['date'], reverse=True)
    
    return jsonify({'activities': activities[:10]}), 200

@dashboard_bp.route('/api/dashboard/revenue-chart', methods=['GET'])
@token_required
@role_required(['admin'])
def get_revenue_chart():
    revenue_data = db.fetch_all("""
        SELECT DATE_FORMAT(payment_date, '%Y-%m') as month, SUM(amount) as total
        FROM payments
        WHERE payment_date >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
        GROUP BY DATE_FORMAT(payment_date, '%Y-%m')
        ORDER BY month ASC
    """)
    
    return jsonify({'revenue_data': revenue_data}), 200