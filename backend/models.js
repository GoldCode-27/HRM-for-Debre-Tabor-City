import mongoose, { Schema } from 'mongoose';

// --- Department ---
const DepartmentSchema = new Schema({
  name: { type: String, required: true },
  code: { type: String, required: true, unique: true },
  description: { type: String },
  managerId: { type: Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

export const Department = mongoose.model('Department', DepartmentSchema);

// --- User ---
const UserSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String }, // For custom auth
  role: { type: String, enum: ['ADMIN', 'HR', 'EMPLOYEE'], default: 'EMPLOYEE' },
  status: { type: String, enum: ['ACTIVE', 'INACTIVE'], default: 'ACTIVE' },
  faceDescriptor: { type: Schema.Types.Mixed },
  isEnrolled: { type: Boolean, default: false },
  departmentId: { type: Schema.Types.ObjectId, ref: 'Department' },
  position: { type: String },
  employeeId: { type: String },
  resetPasswordToken: { type: String },
  resetPasswordExpires: { type: Date }
}, { timestamps: true });

export const User = mongoose.model('User', UserSchema);

// --- Attendance ---
const AttendanceSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  timestamp: { type: Date, default: Date.now },
  type: { type: String, enum: ['IN', 'OUT'], required: true },
  location: {
    lat: Number,
    lng: Number
  },
  status: { type: String, enum: ['ON-SITE', 'REMOTE'], default: 'ON-SITE' },
  method: { type: String, enum: ['FACE', 'AUTO', 'MANUAL'], default: 'FACE' }
}, { timestamps: true });

export const Attendance = mongoose.model('Attendance', AttendanceSchema);

// --- Grievance ---
const GrievanceSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User' }, // Optional for anonymous
  subject: { type: String }, // For backward compatibility
  description: { type: String }, // For backward compatibility
  message: { type: String, required: true }, // Main grievance message
  category: { type: String, enum: ['WORK_CONDITION', 'HARASSMENT', 'TECHNICAL', 'OTHER'], default: 'OTHER' },
  urgency: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH'], default: 'MEDIUM' },
  isAnonymous: { type: Boolean, default: false },
  status: { type: String, enum: ['PENDING', 'RESOLVED', 'IN-PROGRESS'], default: 'PENDING' },
  resolverId: { type: Schema.Types.ObjectId, ref: 'User' },
  resolverNotes: { type: String }
}, { timestamps: true });

export const Grievance = mongoose.model('Grievance', GrievanceSchema);

// --- Audit Log ---
const AuditLogSchema = new Schema({
  adminId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, required: true },
  targetType: { type: String, enum: ['USER', 'DEPARTMENT', 'SYSTEM'], required: true },
  targetId: { type: String },
  details: { type: String, required: true },
  timestamp: { type: Date, default: Date.now }
}, { timestamps: true });

export const AuditLog = mongoose.model('AuditLog', AuditLogSchema);

// --- Notification ---
const NotificationSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, enum: ['DOCUMENT', 'GRIEVANCE', 'SYSTEM'], required: true },
  read: { type: Boolean, default: false },
  link: { type: String }
}, { timestamps: true });

export const Notification = mongoose.model('Notification', NotificationSchema);

// --- Leave Request ---
const LeaveRequestSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  reason: { type: String, required: true },
  type: { type: String, enum: ['SICK', 'VACATION', 'PERSONAL', 'MATERNITY', 'PATERNITY'], default: 'VACATION' },
  status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING' },
  approverId: { type: Schema.Types.ObjectId, ref: 'User' },
  comment: { type: String }
}, { timestamps: true });

export const LeaveRequest = mongoose.model('LeaveRequest', LeaveRequestSchema);

// --- Document ---
const DocumentSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  category: { type: String, enum: ['PENDING_VERIFICATION', 'ID', 'DEGREE', 'CONTRACT', 'OTHER'], default: 'PENDING_VERIFICATION' },
  fileUrl: { type: String },
  fileName: { type: String },
  cloudinaryPublicId: { type: String },
  fileSize: { type: Number },
  mimeType: { type: String },
  status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING' },
  uploadedAt: { type: Date, default: Date.now },
  verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
  verifiedAt: { type: Date },
  notes: { type: String }
}, { timestamps: true });

export const Document = mongoose.model('Document', DocumentSchema);

// --- System Settings ---
const SettingsSchema = new Schema({
  officeLocation: {
    lat: { type: Number, default: 11.8485 },
    lng: { type: Number, default: 38.0197 },
    radiusKm: { type: Number, default: 0.1 } // 100 meters
  },
  systemName: { type: String, default: 'Debre Tabor City Admin HRM' },
  kioskStartTime: { type: String, default: '00:00' },
  kioskEndTime: { type: String, default: '23:59' }
}, { timestamps: true });

export const Settings = mongoose.model('Settings', SettingsSchema);
