from flask import Blueprint, request, jsonify
from auth import token_required, role_required
from database import Database
from datetime import datetime

attendance_bp = Blueprint('attendance', __name__)
db = Database()
db.connect()

@attendance_bp.route('/api/attendance', methods=['GET'])
@token_required
def get_attendance():
    batch_id = request.args.get('batch_id')
    student_id = request.args.get('student_id')
    date = request.args.get('date')
    
    query = """
        SELECT a.*, u.full_name as student_name, b.batch_name, marker.full_name as marked_by_name
        FROM attendance a
        JOIN users u ON a.student_id = u.user_id
        JOIN batches b ON a.batch_id = b.batch_id
        JOIN users marker ON a.marked_by = marker.user_id
        WHERE 1=1
    """
    params = []
    
    if batch_id:
        query += " AND a.batch_id = %s"
        params.append(batch_id)
    
    if student_id:
        query += " AND a.student_id = %s"
        params.append(student_id)
    
    if date:
        query += " AND a.attendance_date = %s"
        params.append(date)
    
    query += " ORDER BY a.attendance_date DESC, u.full_name ASC"
    
    attendance = db.fetch_all(query, tuple(params) if params else None)
    return jsonify({'attendance': attendance}), 200

@attendance_bp.route('/api/attendance/mark', methods=['POST'])
@token_required
@role_required(['admin', 'teacher'])
def mark_attendance():
    data = request.get_json()
    
    required_fields = ['batch_id', 'attendance_date', 'attendance_records']
    for field in required_fields:
        if field not in data:
            return jsonify({'message': f'{field} is required'}), 400
    
    success_count = 0
    errors = []
    
    for record in data['attendance_records']:
        query = """
            INSERT INTO attendance (batch_id, student_id, attendance_date, status, remarks, marked_by)
            VALUES (%s, %s, %s, %s, %s, %s)
            ON DUPLICATE KEY UPDATE status = %s, remarks = %s, marked_by = %s
        """
        
        params = (
            data['batch_id'],
            record['student_id'],
            data['attendance_date'],
            record['status'],
            record.get('remarks'),
            request.user['user_id'],
            record['status'],
            record.get('remarks'),
            request.user['user_id']
        )
        
        cursor = db.execute_query(query, params)
        
        if cursor:
            success_count += 1
        else:
            errors.append(f"Failed for student_id: {record['student_id']}")
    
    return jsonify({
        'message': f'Attendance marked for {success_count} students',
        'errors': errors
    }), 200 if not errors else 207

@attendance_bp.route('/api/attendance/report', methods=['GET'])
@token_required
def get_attendance_report():
    batch_id = request.args.get('batch_id', type=int)
    student_id = request.args.get('student_id', type=int)
    start_date = request.args.get('start_date')
    end_date = request.args.get('end_date')
    
    if not (batch_id or student_id):
        return jsonify({'message': 'batch_id or student_id required'}), 400
    
    if student_id:
        report = db.fetch_one("""
            SELECT 
                u.full_name as student_name,
                COUNT(*) as total_days,
                SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) as present_days,
                SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END) as absent_days,
                SUM(CASE WHEN a.status = 'late' THEN 1 ELSE 0 END) as late_days,
                SUM(CASE WHEN a.status = 'leave' THEN 1 ELSE 0 END) as leave_days,
                ROUND((SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) / COUNT(*)) * 100, 2) as attendance_percentage
            FROM attendance a
            JOIN users u ON a.student_id = u.user_id
            WHERE a.student_id = %s
            GROUP BY a.student_id, u.full_name
        """, (student_id,))
        
        return jsonify({'report': report}), 200
    
    else:
        query = """
            SELECT 
                u.user_id, u.full_name as student_name,
                COUNT(*) as total_days,
                SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) as present_days,
                SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END) as absent_days,
                ROUND((SUM(CASE WHEN a.status = 'present' THEN 1 ELSE 0 END) / COUNT(*)) * 100, 2) as attendance_percentage
            FROM attendance a
            JOIN users u ON a.student_id = u.user_id
            WHERE a.batch_id = %s
        """
        params = [batch_id]
        
        if start_date:
            query += " AND a.attendance_date >= %s"
            params.append(start_date)
        
        if end_date:
            query += " AND a.attendance_date <= %s"
            params.append(end_date)
        
        query += " GROUP BY u.user_id, u.full_name ORDER BY u.full_name"
        
        report = db.fetch_all(query, tuple(params))
        return jsonify({'report': report}), 200