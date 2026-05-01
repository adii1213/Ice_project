export const API_BASE_URL =
  process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export const ROLES = {
  ADMIN:   'admin',
  TEACHER: 'teacher',
  STUDENT: 'student',
};

export const PAYMENT_METHODS = [
  { value: 'cash',          label: 'Cash' },
  { value: 'card',          label: 'Card' },
  { value: 'online',        label: 'Online Transfer' },
  { value: 'cheque',        label: 'Cheque' },
];

export const ATTENDANCE_STATUS = [
  { value: 'present', label: 'Present', color: 'success'   },
  { value: 'absent',  label: 'Absent',  color: 'danger'    },
  { value: 'late',    label: 'Late',    color: 'warning'   },
  { value: 'leave',   label: 'Leave',   color: 'secondary' },
];

export const BATCH_STATUS = [
  { value: 'upcoming',  label: 'Upcoming'  },
  { value: 'ongoing',   label: 'Ongoing'   },
  { value: 'completed', label: 'Completed' },
];

export const GRADES = ['A+', 'A', 'B+', 'B', 'C', 'D', 'F'];

export const GENDERS = ['Male', 'Female', 'Other'];

export const FEE_TYPES = [
  { value: 'registration', label: 'Registration Fee' },
  { value: 'tuition',      label: 'Tuition Fee'      },
  { value: 'exam',         label: 'Exam Fee'          },
  { value: 'certificate',  label: 'Certificate Fee'   },
  { value: 'library',      label: 'Library Fee'       },
  { value: 'other',        label: 'Other'             },
];