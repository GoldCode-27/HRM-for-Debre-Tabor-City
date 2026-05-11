import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { User, Department } from './models.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seed...');
    
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Create Departments
    console.log('\n📁 Creating departments...');
    
    const departments = [
      { name: 'Administration', code: 'ADM', description: 'City Administration Office' },
      { name: 'Human Resources', code: 'HR', description: 'Human Resources Department' },
      { name: 'Finance', code: 'FIN', description: 'Finance and Budget Department' },
      { name: 'Public Works', code: 'PW', description: 'Public Works and Infrastructure' },
      { name: 'Health Services', code: 'HS', description: 'City Health Services' },
    ];

    await Department.deleteMany({}); // Clear existing
    const createdDepts = await Department.insertMany(departments);
    console.log(`✅ Created ${createdDepts.length} departments`);

    // Create Users
    console.log('\n👥 Creating users...');
    
    const users = [
      {
        name: 'System Administrator',
        email: 'admin@dt.gov.et',
        password: await bcrypt.hash('admin123', 10),
        role: 'ADMIN',
        status: 'ACTIVE',
        position: 'System Administrator',
        employeeId: 'DT-ADM-001',
        departmentId: createdDepts[0]._id
      },
      {
        name: 'HR Manager',
        email: 'hr@dt.gov.et',
        password: await bcrypt.hash('hr123', 10),
        role: 'HR',
        status: 'ACTIVE',
        position: 'HR Manager',
        employeeId: 'DT-HR-001',
        departmentId: createdDepts[1]._id
      },
      {
        name: 'employee',
        email: 'employee@dt.gov.et',
        password: await bcrypt.hash('emp123', 10),
        role: 'EMPLOYEE',
        status: 'ACTIVE',
        position: 'Staff Member',
        employeeId: 'DT-EMP-001',
        departmentId: createdDepts[2]._id
      },
      {
        name: 'staff2',
        email: 'staff2@dt.gov.et',
        password: await bcrypt.hash('emp123', 10),
        role: 'EMPLOYEE',
        status: 'ACTIVE',
        position: 'Senior Officer',
        employeeId: 'DT-EMP-002',
        departmentId: createdDepts[3]._id
      },
      {
        name: 'Ahmed Hassan',
        email: 'ahmed.hassan@dt.gov.et',
        password: await bcrypt.hash('emp123', 10),
        role: 'EMPLOYEE',
        status: 'ACTIVE',
        position: 'Health Officer',
        employeeId: 'DT-EMP-003',
        departmentId: createdDepts[4]._id
      }
    ];

    await User.deleteMany({}); // Clear existing
    const createdUsers = await User.insertMany(users);
    console.log(`✅ Created ${createdUsers.length} users`);

    // Display credentials
    console.log('\n🔐 Login Credentials:');
    console.log('═══════════════════════════════════════════════════');
    console.log('\n👑 ADMIN:');
    console.log('   Email: admin@dt.gov.et');
    console.log('   Password: admin123');
    console.log('   Role: System Administrator');
    
    console.log('\n👔 HR MANAGER:');
    console.log('   Email: hr@dt.gov.et');
    console.log('   Password: hr123');
    console.log('   Role: Human Resources');
    
    console.log('\n👤 EMPLOYEES:');
    console.log('   Email: employee@dt.gov.et');
    console.log('   Password: emp123');
    console.log('   Role: Employee');
    
    console.log('\n   Email: jane.smith@dt.gov.et');
    console.log('   Password: emp123');
    console.log('   Role: Employee');
    
    console.log('\n   Email: ahmed.hassan@dt.gov.et');
    console.log('   Password: emp123');
    console.log('   Role: Employee');
    
    console.log('\n═══════════════════════════════════════════════════');
    console.log('\n✅ Database seeded successfully!');
    console.log('🚀 You can now login with the credentials above\n');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
}

seedDatabase();
