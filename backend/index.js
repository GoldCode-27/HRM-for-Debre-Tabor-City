import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { User, Department, Attendance, Grievance, AuditLog, Notification, LeaveRequest, Document, Settings } from './models.js';
import { v2 as cloudinary } from 'cloudinary';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import validateEmail from 'deep-email-validator';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Configure multer for Cloudinary storage
const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'employee_documents',
    allowed_formats: ['jpg', 'png', 'pdf', 'doc', 'docx'],
    resource_type: 'auto'
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Accept images and PDFs
    const allowedTypes = /jpeg|jpg|png|pdf|doc|docx/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only images, PDFs, and documents are allowed!'));
    }
  }
});

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;
  const MONGODB_URI = process.env.MONGODB_URI;
  const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';

  // Disable buffering so that queries fail immediately if not connected
  mongoose.set('bufferCommands', false);

  if (!MONGODB_URI) {
    console.error('MONGODB_URI not found in environment variables. Application will fail to connect to database.');
  } else {
    try {
      await mongoose.connect(MONGODB_URI, {
        serverSelectionTimeoutMS: 5000,
      });
      console.log('Connected to MongoDB');
      
      // Initialize default settings if they don't exist
      const settingsCount = await Settings.countDocuments();
      if (settingsCount === 0) {
        await new Settings().save();
        console.log('Default system settings initialized');
      }
    } catch (err) {
      console.error('MongoDB Connection Error:', err);
    }
  }

  app.use(cors());
  app.use(express.json());

  // --- DB Connection Check Middleware ---
  app.use('/api', (req, res, next) => {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ 
        message: 'Database connection not established. Please ensure MONGODB_URI is set correctly in environment variables.' 
      });
    }
    next();
  });

  // --- Auth Middleware ---
  const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ message: 'Authentication required' });

    jwt.verify(token, JWT_SECRET, (err, user) => {
      if (err) return res.status(403).json({ message: 'Invalid or expired token' });
      req.user = user;
      next();
    });
  };

  // --- Biometric Security Helpers ---
  const BIOMETRIC_SECRET = process.env.BIOMETRIC_ENCRYPTION_KEY || 'biometric-default-key-32-chars-long!!!';
  const ENCRYPTION_ALGO = 'aes-256-cbc';

  const getEncryptionKey = () => {
    return crypto.createHash('sha256').update(String(BIOMETRIC_SECRET)).digest();
  };

  const encryptDescriptor = (descriptor) => {
    if (!descriptor || !Array.isArray(descriptor)) return null;
    try {
      const iv = crypto.randomBytes(16);
      const key = getEncryptionKey();
      const cipher = crypto.createCipheriv(ENCRYPTION_ALGO, key, iv);
      let encrypted = cipher.update(JSON.stringify(descriptor), 'utf8', 'hex');
      encrypted += cipher.final('hex');
      return `${iv.toString('hex')}:${encrypted}`;
    } catch (err) {
      console.error('Encryption Error:', err);
      return null;
    }
  };

  const decryptDescriptor = (encryptedData) => {
    if (!encryptedData || typeof encryptedData !== 'string') return null;
    try {
      const [ivHex, encryptedText] = encryptedData.split(':');
      if (!ivHex || !encryptedText) return null;
      
      const iv = Buffer.from(ivHex, 'hex');
      const key = getEncryptionKey();
      const decipher = crypto.createDecipheriv(ENCRYPTION_ALGO, key, iv);
      let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      return JSON.parse(decrypted);
    } catch (err) {
      // If decryption fails, it might be unencrypted data (fallback)
      console.error('Decryption Error:', err);
      return null;
    }
  };

  // --- Email Real-Live Validation Helper ---
  const isEmailValid = async (email) => {
    // Basic regex check first for speed
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!regex.test(email)) return { valid: false, reason: 'Invalid format' };

    try {
      const res = await validateEmail({
        email,
        validateSMTP: true,
        validateDisposable: true,
        validateMX: true,
        validateTypo: true
      });
      return res;
    } catch (err) {
      console.error('Email validation error:', err);
      return { valid: true }; // Fallback to true if service fails to prevent locking out users
    }
  };

  // --- Audit Logger Helper ---
  const logAudit = async (adminId, action, targetType, targetId, details) => {
    try {
      const log = new AuditLog({ adminId, action, targetType, targetId, details });
      await log.save();
    } catch (err) {
      console.error('Audit Log Error:', err);
    }
  };

  // --- Auth Routes ---
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { name, email, password, role } = req.body;
      
      const emailRes = await isEmailValid(email);
      if (!emailRes.valid) {
        return res.status(400).json({ 
          message: `The email address "${email}" is not a live/active account. Please use a valid working Gmail or professional email.` 
        });
      }

      const existingUser = await User.findOne({ email });
      if (existingUser) return res.status(400).json({ message: 'User already exists' });

      const hashedPassword = password ? await bcrypt.hash(password, 10) : undefined;
      const user = new User({ name, email, password: hashedPassword, role: role || 'EMPLOYEE' });
      await user.save();

      const token = jwt.sign({ id: user._id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
      res.status(201).json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      const user = await User.findOne({ email });
      if (!user) return res.status(404).json({ message: 'User not found' });

      if (password && user.password) {
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });
      }

      const token = jwt.sign({ id: user._id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
      res.json({ token, user: { id: user._id, name: user.name, email: user.email, role: user.role } });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });
  
  app.post('/api/auth/change-password', authenticateToken, async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;
      const user = await User.findById(req.user.id);
      if (!user) return res.status(404).json({ message: 'User not found' });

      if (user.password) {
        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) return res.status(400).json({ message: 'Current password is incorrect' });
      }

      user.password = await bcrypt.hash(newPassword, 10);
      await user.save();

      res.json({ message: 'Password updated successfully' });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get('/api/auth/me', authenticateToken, async (req, res) => {
    try {
      const user = await User.findById(req.user.id).select('-password');
      if (user && typeof user.faceDescriptor === 'string') {
        user.faceDescriptor = decryptDescriptor(user.faceDescriptor);
      }
      res.json(user);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  // Password Reset Routes
  app.post('/api/auth/forgot-password', async (req, res) => {
    try {
      const { email } = req.body;
      const user = await User.findOne({ email });
      if (!user) {
        // Return 200 even if user not found to prevent email enumeration
        return res.status(200).json({ message: 'If that email is in our system, a reset link has been sent.' });
      }

      const resetToken = crypto.randomBytes(32).toString('hex');
      user.resetPasswordToken = resetToken;
      user.resetPasswordExpires = Date.now() + 3600000; // 1 hour
      await user.save();

      // Configure nodemailer with real SMTP
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT),
        secure: process.env.SMTP_PORT === '465', // true for 465, false for other ports
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/?reset=${resetToken}`;
      
      await transporter.sendMail({
        from: `"HR System" <${process.env.SMTP_USER}>`,
        to: user.email,
        subject: "Password Reset Request",
        html: `
          <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 10px; max-width: 600px;">
            <h2 style="color: #2563eb;">Password Reset Request</h2>
            <p>You requested a password reset for your account at <strong>Debre Tabor City Admin HRM</strong>.</p>
            <p>Please click the button below to set a new password. This link is valid for 1 hour.</p>
            <a href="${resetUrl}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: bold; margin: 20px 0;">Reset My Password</a>
            <p style="color: #64748b; font-size: 12px;">If you didn't request this, please ignore this email. Your password will remain unchanged.</p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
            <p style="color: #94a3b8; font-size: 10px;">If the button doesn't work, copy and paste this link into your browser: <br/> ${resetUrl}</p>
          </div>
        `,
      });

      console.log("Password Reset Link sent to:", user.email);

      res.status(200).json({ message: 'If that email is in our system, a reset link has been sent.' });
    } catch (err) {
      console.error('Forgot password error:', err);
      res.status(500).json({ message: 'Error processing request' });
    }
  });

  app.post('/api/auth/reset-password', async (req, res) => {
    try {
      const { token, password } = req.body;
      const user = await User.findOne({
        resetPasswordToken: token,
        resetPasswordExpires: { $gt: Date.now() }
      });

      if (!user) {
        return res.status(400).json({ message: 'Password reset token is invalid or has expired.' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      user.password = hashedPassword;
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;
      await user.save();

      res.status(200).json({ message: 'Password has been updated successfully.' });
    } catch (err) {
      console.error('Reset password error:', err);
      res.status(500).json({ message: 'Error processing request' });
    }
  });

  // --- User Routes ---
  app.get('/api/users', authenticateToken, async (req, res) => {
    try {
      // By default, hide faceDescriptor from the user list for security
      const users = await User.find().select('-password -faceDescriptor');
      res.json(users);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/users', authenticateToken, async (req, res) => {
    try {
      if (req.user.role !== 'ADMIN' && req.user.role !== 'HR') {
        return res.status(403).json({ message: 'Only HR/Admin can create users' });
      }

      const { name, email, password, role, departmentId, position, employeeId } = req.body;
      
      const emailRes = await isEmailValid(email);
      if (!emailRes.valid) {
        return res.status(400).json({ 
          message: `Validation Failed: "${email}" appears to be an inactive or non-existent mailbox. A live account is required.` 
        });
      }

      // Check if user already exists
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ message: 'User with this email already exists' });
      }

      const hashedPassword = password ? await bcrypt.hash(password, 10) : undefined;
      const user = new User({ 
        name, 
        email, 
        password: hashedPassword, 
        role: role || 'EMPLOYEE',
        departmentId: departmentId || null,
        position: position || null,
        employeeId: employeeId || null,
        status: 'ACTIVE'
      });
      await user.save();

      await logAudit(req.user.id, 'CREATE_USER', 'USER', user._id.toString(), `Created user: ${user.name} (${user.email})`);

      res.status(201).json(user);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch('/api/users/:id', authenticateToken, async (req, res) => {
    try {
      if (req.body.departmentId === '') {
        req.body.departmentId = null;
      }

      // Handle faceDescriptor encryption
      if (req.body.faceDescriptor && Array.isArray(req.body.faceDescriptor)) {
        req.body.faceDescriptor = encryptDescriptor(req.body.faceDescriptor);
        req.body.isEnrolled = true;
      }

      const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true }).select('-password');
      
      if (req.user.role === 'ADMIN' || req.user.role === 'HR') {
        const changes = Object.keys(req.body).join(', ');
        await logAudit(req.user.id, 'UPDATE_USER', 'USER', req.params.id, `Updated fields: ${changes}`);
      }
      
      res.json(user);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  // --- Secure Biometric Endpoint ---
  app.get('/api/biometrics/descriptors', authenticateToken, async (req, res) => {
    try {
      // Fetch users with face descriptors
      const usersWithDescriptors = await User.find({ 
        faceDescriptor: { $exists: true, $ne: null } 
      }).select('name faceDescriptor');

      // Decrypt descriptors before sending to authorized client
      const result = usersWithDescriptors.map(user => {
        let descriptor = user.faceDescriptor;
        if (typeof descriptor === 'string') {
          descriptor = decryptDescriptor(descriptor);
        }
        return {
          _id: user._id,
          name: user.name,
          faceDescriptor: descriptor
        };
      }).filter(u => u.faceDescriptor !== null);

      res.json(result);
    } catch (err) {
      console.error('Biometric fetch error:', err);
      res.status(500).json({ message: 'Error retrieving biometric data' });
    }
  });

  // --- Admin Password Reset ---
  app.patch('/api/users/:id/reset-password', authenticateToken, async (req, res) => {
    try {
      if (req.user.role !== 'ADMIN' && req.user.role !== 'HR') {
        return res.status(403).json({ message: 'Only HR/Admin can manually reset passwords' });
      }

      const { newPassword } = req.body;
      if (!newPassword || newPassword.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters' });
      }

      const hashedPassword = await bcrypt.hash(newPassword, 10);
      const user = await User.findByIdAndUpdate(req.params.id, { 
        password: hashedPassword,
        resetPasswordToken: undefined,
        resetPasswordExpires: undefined
      }, { new: true });

      if (!user) return res.status(404).json({ message: 'User not found' });

      await logAudit(req.user.id, 'MANUAL_PASSWORD_RESET', 'USER', req.params.id, `Manually reset password for ${user.name}`);

      res.json({ message: `Password for ${user.name} has been reset to the provided value.` });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete('/api/users/:id', authenticateToken, async (req, res) => {
    try {
      if (req.user.role !== 'ADMIN' && req.user.role !== 'HR') {
        return res.status(403).json({ message: 'Only HR/Admin can delete users' });
      }

      // Prevent deleting yourself
      if (req.params.id === req.user.id) {
        return res.status(400).json({ message: 'Cannot delete your own account' });
      }

      const user = await User.findById(req.params.id);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      await User.findByIdAndDelete(req.params.id);
      
      await logAudit(req.user.id, 'DELETE_USER', 'USER', req.params.id, `Deleted user: ${user.name} (${user.email})`);

      res.json({ message: 'User deleted successfully' });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  // --- Department Routes ---
  app.get('/api/departments', authenticateToken, async (req, res) => {
    try {
      const departments = await Department.find().populate('managerId', 'name');
      res.json(departments);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/departments', authenticateToken, async (req, res) => {
    try {
      if (req.body.managerId === '') {
        req.body.managerId = null;
      }
      const dept = new Department(req.body);
      await dept.save();
      
      await logAudit(req.user.id, 'CREATE_DEPARTMENT', 'DEPARTMENT', dept._id.toString(), `Created department: ${dept.name}`);
      
      res.status(201).json(dept);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch('/api/departments/:id', authenticateToken, async (req, res) => {
    try {
      if (req.body.managerId === '') {
        req.body.managerId = null;
      }
      const dept = await Department.findByIdAndUpdate(req.params.id, req.body, { new: true });
      
      await logAudit(req.user.id, 'UPDATE_DEPARTMENT', 'DEPARTMENT', req.params.id, `Updated department fields: ${Object.keys(req.body).join(', ')}`);
      
      res.json(dept);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete('/api/departments/:id', authenticateToken, async (req, res) => {
    try {
      const dept = await Department.findByIdAndDelete(req.params.id);
      if (dept) {
        await User.updateMany({ departmentId: req.params.id }, { $set: { departmentId: null } });
        await logAudit(req.user.id, 'DELETE_DEPARTMENT', 'DEPARTMENT', req.params.id, `Deleted department: ${dept.name}`);
      }
      res.json({ message: 'Department deleted' });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  // --- Attendance Routes ---
  app.get('/api/attendance', authenticateToken, async (req, res) => {
    try {
      const query = {};
      if (req.user.role === 'EMPLOYEE') query.userId = req.user.id;
      
      const { startDate, endDate } = req.query;
      if (startDate || endDate) {
        query.timestamp = {};
        if (startDate) query.timestamp.$gte = new Date(startDate);
        if (endDate) {
          const eDate = new Date(endDate);
          eDate.setHours(23, 59, 59, 999);
          query.timestamp.$lte = eDate;
        }
      }

      const attendance = await Attendance.find(query).sort({ timestamp: -1 }).populate('userId', 'name');
      res.json(attendance);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  // --- Notifications Routes ---
  app.get('/api/notifications', authenticateToken, async (req, res) => {
    try {
      const notifications = await Notification.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(20);
      res.json(notifications);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch('/api/notifications/:id', authenticateToken, async (req, res) => {
    try {
      const notification = await Notification.findOneAndUpdate(
        { _id: req.params.id, userId: req.user.id },
        req.body,
        { new: true }
      );
      res.json(notification);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/attendance', authenticateToken, async (req, res) => {
    try {
      // Check kiosk time window from settings
      const settings = await Settings.findOne();
      if (settings && settings.kioskStartTime && settings.kioskEndTime) {
        const now = new Date();
        const currentStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        
        if (currentStr < settings.kioskStartTime || currentStr > settings.kioskEndTime) {
          return res.status(403).json({ 
            message: `Attendance service is currently offline. Allowed hours: ${settings.kioskStartTime} to ${settings.kioskEndTime}.` 
          });
        }
      }

      const attendance = new Attendance(req.body);
      await attendance.save();
      res.status(201).json(attendance);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  // --- Grievance Routes ---
  app.get('/api/grievances', authenticateToken, async (req, res) => {
    try {
      const query = {};
      if (req.user.role === 'EMPLOYEE') query.userId = req.user.id;
      const grievances = await Grievance.find(query).sort({ createdAt: -1 }).populate('userId', 'name');
      res.json(grievances);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/grievances', authenticateToken, async (req, res) => {
    try {
      const { message, category, urgency, isAnonymous, subject } = req.body;
      
      console.log('Grievance submission received:', {
        type: isAnonymous ? 'ANONYMOUS' : 'IDENTIFIED',
        category,
        urgency
      });

      if (!message || message.trim() === '') {
        return res.status(400).json({ message: 'Message is required' });
      }

      const grievanceData = {
        message,
        category: category || 'OTHER',
        urgency: urgency || 'MEDIUM',
        isAnonymous: isAnonymous || false,
        status: 'PENDING',
        subject
      };

      // Stripping identifying information: only add userId if NOT anonymous
      if (!isAnonymous) {
        grievanceData.userId = req.user.id;
      }

      const grievance = new Grievance(grievanceData);
      await grievance.save();
      console.log('Grievance saved:', grievance._id);

      const hrAndAdmins = await User.find({ role: { $in: ['HR', 'ADMIN'] } });
      const submitter = await User.findById(req.user.id);
      
      const notificationPromises = hrAndAdmins.map(admin => {
        const notification = new Notification({
          userId: admin._id,
          title: 'New Grievance Submitted',
          message: `${isAnonymous ? 'An anonymous employee' : (submitter?.name || 'An employee')} submitted a ${urgency} priority grievance`,
          type: 'GRIEVANCE',
          link: '/grievances'
        });
        return notification.save();
      });

      await Promise.all(notificationPromises);
      console.log('Notifications sent to HR/Admin');

      res.status(201).json(grievance);
    } catch (err) {
      console.error('Grievance submission error:', err);
      res.status(500).json({ message: err.message });
    }
  });

  app.patch('/api/grievances/:id', authenticateToken, async (req, res) => {
    try {
      if (req.user.role !== 'HR' && req.user.role !== 'ADMIN') {
        return res.status(403).json({ message: 'Only HR/Admin can update grievances' });
      }

      const updates = { ...req.body };
      if (req.body.status) {
        updates.resolverId = req.user.id;
      }

      const grievance = await Grievance.findByIdAndUpdate(req.params.id, updates, { new: true });
      
      // Notify the employee if not anonymous
      if (grievance && grievance.userId && req.body.status) {
        const notification = new Notification({
          userId: grievance.userId,
          title: `Grievance ${req.body.status}`,
          message: `Your grievance has been ${req.body.status.toLowerCase()}.`,
          type: 'GRIEVANCE',
        });
        await notification.save();
      }

      await logAudit(req.user.id, 'UPDATE_GRIEVANCE', 'SYSTEM', req.params.id, `Status updated to ${req.body.status || 'modified'}`);

      res.json(grievance);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  // --- Leave Request Routes ---
  app.get('/api/leave-requests', authenticateToken, async (req, res) => {
    try {
      const query = {};
      if (req.user.role === 'EMPLOYEE') {
        query.userId = req.user.id;
      }
      const requests = await LeaveRequest.find(query)
        .sort({ createdAt: -1 })
        .populate('userId', 'name email employeeId')
        .populate('approverId', 'name');
      res.json(requests);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/leave-requests', authenticateToken, async (req, res) => {
    try {
      const data = { ...req.body, userId: req.user.id, status: 'PENDING' };
      const leaveRequest = new LeaveRequest(data);
      await leaveRequest.save();

      const hrAndAdmins = await User.find({ role: { $in: ['HR', 'ADMIN'] } });
      const submitter = await User.findById(req.user.id);
      
      const notificationPromises = hrAndAdmins.map(admin => {
        const notification = new Notification({
          userId: admin._id,
          title: 'New Leave Request',
          message: `${submitter?.name || 'An employee'} requested leave from ${new Date(leaveRequest.startDate).toLocaleDateString()} to ${new Date(leaveRequest.endDate).toLocaleDateString()}`,
          type: 'SYSTEM',
        });
        return notification.save();
      });
      await Promise.all(notificationPromises);

      res.status(201).json(leaveRequest);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch('/api/leave-requests/:id', authenticateToken, async (req, res) => {
    try {
      if (req.user.role === 'EMPLOYEE' && req.body.status) {
        return res.status(403).json({ message: 'Employees cannot change leave status' });
      }

      const updateData = { ...req.body };
      if (req.body.status) {
        updateData.approverId = req.user.id;
      }

      const leaveRequest = await LeaveRequest.findByIdAndUpdate(req.params.id, updateData, { new: true });
      
      if (req.body.status && leaveRequest) {
        const notification = new Notification({
          userId: leaveRequest.userId,
          title: `Leave Request ${req.body.status}`,
          message: `Your leave request from ${new Date(leaveRequest.startDate).toLocaleDateString()} has been ${req.body.status.toLowerCase()}.${req.body.comment ? ` Comment: ${req.body.comment}` : ''}`,
          type: 'SYSTEM',
        });
        await notification.save();
      }

      await logAudit(req.user.id, 'UPDATE_LEAVE', 'SYSTEM', req.params.id, `Status updated to ${req.body.status || 'modified'}`);

      res.json(leaveRequest);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete('/api/leave-requests/:id', authenticateToken, async (req, res) => {
    try {
      const leaveRequest = await LeaveRequest.findById(req.params.id).populate('userId', 'name email employeeId');
      
      if (!leaveRequest) {
        return res.status(404).json({ message: 'Leave request not found' });
      }

      // Only the owner can cancel their own pending request
      if (leaveRequest.userId._id.toString() !== req.user.id) {
        return res.status(403).json({ message: 'You can only cancel your own leave requests' });
      }

      // Only pending requests can be cancelled
      if (leaveRequest.status !== 'PENDING') {
        return res.status(400).json({ message: 'Only pending requests can be cancelled' });
      }

      // Notify HR/Admin about cancellation
      const hrAndAdmins = await User.find({ role: { $in: ['HR', 'ADMIN'] } });
      const employee = leaveRequest.userId;
      
      const notificationPromises = hrAndAdmins.map(admin => {
        const notification = new Notification({
          userId: admin._id,
          title: 'Leave Request Cancelled',
          message: `${employee.name} (${employee.employeeId}) cancelled their leave request from ${new Date(leaveRequest.startDate).toLocaleDateString()} to ${new Date(leaveRequest.endDate).toLocaleDateString()}`,
          type: 'SYSTEM',
        });
        return notification.save();
      });
      await Promise.all(notificationPromises);

      await LeaveRequest.findByIdAndDelete(req.params.id);

      await logAudit(req.user.id, 'CANCEL_LEAVE', 'SYSTEM', req.params.id, `Cancelled leave request from ${new Date(leaveRequest.startDate).toLocaleDateString()} to ${new Date(leaveRequest.endDate).toLocaleDateString()}`);

      console.log(`Leave request ${req.params.id} cancelled by ${employee.name}`);

      res.json({ message: 'Leave request cancelled successfully' });
    } catch (err) {
      console.error('Leave cancellation error:', err);
      res.status(500).json({ message: err.message });
    }
  });

  // --- Dashboard Data ---
  app.get('/api/dashboard/stats', authenticateToken, async (req, res) => {
    try {
      const employeeCount = await User.countDocuments({ role: 'EMPLOYEE' });
      const activeEmployeeCount = await User.countDocuments({ role: 'EMPLOYEE', status: 'ACTIVE' });
      const departmentCount = await Department.countDocuments();
      const pendingGrievances = await Grievance.countDocuments({ status: 'PENDING' });

      res.json({
        employees: employeeCount,
        activeEmployees: activeEmployeeCount,
        departments: departmentCount,
        pendingGrievances: pendingGrievances
      });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get('/api/audit-logs', authenticateToken, async (req, res) => {
    try {
      if (req.user.role !== 'ADMIN') {
        return res.status(403).json({ message: 'Only admins can view audit logs' });
      }
      const logs = await AuditLog.find().sort({ timestamp: -1 }).populate('adminId', 'name email').limit(100);
      res.json(logs);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete('/api/audit-logs/:id', authenticateToken, async (req, res) => {
    try {
      if (req.user.role !== 'ADMIN' && req.user.role !== 'HR') {
        return res.status(403).json({ message: 'Only HR/Admin can delete audit logs' });
      }
      await AuditLog.findByIdAndDelete(req.params.id);
      res.json({ message: 'Audit log entry deleted successfully' });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/audit-logs/bulk-delete', authenticateToken, async (req, res) => {
    try {
      if (req.user.role !== 'ADMIN' && req.user.role !== 'HR') {
        return res.status(403).json({ message: 'Only HR/Admin can delete audit logs' });
      }
      const { ids } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ message: 'No log IDs provided' });
      }
      await AuditLog.deleteMany({ _id: { $in: ids } });
      res.json({ message: `${ids.length} log entries deleted successfully` });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  // --- Document Routes ---
  app.get('/api/documents', authenticateToken, async (req, res) => {
    try {
      const query = {};
      if (req.user.role === 'EMPLOYEE') {
        query.userId = req.user.id;
      }
      const documents = await Document.find(query)
        .sort({ uploadedAt: -1 })
        .populate('userId', 'name email employeeId')
        .populate('verifiedBy', 'name');
      res.json(documents);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post('/api/documents', authenticateToken, upload.single('file'), async (req, res) => {
    try {
      console.log('Document upload request received');
      console.log('File:', req.file);
      console.log('Body:', req.body);
      console.log('User:', req.user);

      const { title, category } = req.body;
      const userId = req.user.id;

      if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
      }

      const fileData = {
        fileName: req.file.originalname,
        fileUrl: req.file.path, // Cloudinary secure URL
        cloudinaryPublicId: req.file.filename, // Cloudinary public ID
        fileSize: req.file.size,
        mimeType: req.file.mimetype
      };

      const document = new Document({
        userId,
        title: title || req.file.originalname,
        category: category || 'PENDING_VERIFICATION',
        status: 'PENDING',
        ...fileData
      });

      await document.save();
      console.log('Document saved:', document._id);

      // Notify HR/Admin
      const hrAndAdmins = await User.find({ role: { $in: ['HR', 'ADMIN'] } });
      const uploader = await User.findById(userId);
      
      const notificationPromises = hrAndAdmins.map(admin => {
        const notification = new Notification({
          userId: admin._id,
          title: 'New Document Uploaded',
          message: `${uploader?.name || 'An employee'} uploaded a new document: ${document.title}`,
          type: 'DOCUMENT',
        });
        return notification.save();
      });
      await Promise.all(notificationPromises);

      res.status(201).json(document);
    } catch (err) {
      console.error('Document upload error:', err);
      res.status(500).json({ message: err.message });
    }
  });

  // Multer error handler
  app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ message: 'File too large. Maximum size is 10MB.' });
      }
      return res.status(400).json({ message: err.message });
    } else if (err) {
      return res.status(400).json({ message: err.message });
    }
    next();
  });

  app.patch('/api/documents/:id', authenticateToken, async (req, res) => {
    try {
      const updates = { ...req.body };
      
      // If HR/Admin is verifying
      if (req.body.status && (req.user.role === 'HR' || req.user.role === 'ADMIN')) {
        updates.verifiedBy = req.user.id;
        updates.verifiedAt = new Date();
      }

      const document = await Document.findByIdAndUpdate(req.params.id, updates, { new: true });
      
      if (req.body.status && document) {
        // Notify document owner
        const notification = new Notification({
          userId: document.userId,
          title: `Document ${req.body.status}`,
          message: `Your document "${document.title}" has been ${req.body.status.toLowerCase()}.`,
          type: 'DOCUMENT',
        });
        await notification.save();
      }

      await logAudit(req.user.id, 'UPDATE_DOCUMENT', 'SYSTEM', req.params.id, `Document status updated to ${req.body.status || 'modified'}`);

      res.json(document);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.delete('/api/documents/:id', authenticateToken, async (req, res) => {
    try {
      const document = await Document.findById(req.params.id);
      
      // Only owner or HR/Admin can delete
      if (req.user.role === 'EMPLOYEE' && document.userId.toString() !== req.user.id) {
        return res.status(403).json({ message: 'You can only delete your own documents' });
      }

      // Delete file from Cloudinary
      if (document.cloudinaryPublicId) {
        try {
          await cloudinary.uploader.destroy(document.cloudinaryPublicId);
          console.log('Cloudinary file deleted:', document.cloudinaryPublicId);
        } catch (err) {
          console.error('Error deleting from Cloudinary:', err);
        }
      }

      await Document.findByIdAndDelete(req.params.id);
      res.json({ message: 'Document deleted' });
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.get('/api/settings', authenticateToken, async (req, res) => {
    try {
      let settings = await Settings.findOne();
      if (!settings) {
        settings = new Settings();
        await settings.save();
      }
      res.json(settings);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  app.patch('/api/settings', authenticateToken, async (req, res) => {
    try {
      if (req.user.role !== 'ADMIN' && req.user.role !== 'HR') {
        return res.status(403).json({ message: 'Only HR/Admin can update system settings' });
      }
      const settings = await Settings.findOneAndUpdate({}, req.body, { new: true, upsert: true });
      await logAudit(req.user.id, 'UPDATE_SETTINGS', 'SYSTEM', 'GLOBAL', `Updated system settings: ${Object.keys(req.body).join(', ')}`);
      res.json(settings);
    } catch (err) {
      res.status(500).json({ message: err.message });
    }
  });

  // Serve uploaded files (kept for legacy support if needed, but Cloudinary handles its own URLs)
  // app.use('/uploads', express.static(uploadsDir));

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Backend server running on http://localhost:${PORT}`);
  });
}

startServer();
