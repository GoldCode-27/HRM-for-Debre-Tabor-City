import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

console.log('Testing backend startup...');
console.log('MONGODB_URI:', process.env.MONGODB_URI);
console.log('JWT_SECRET:', process.env.JWT_SECRET ? 'Set' : 'Not set');
console.log('PORT:', process.env.PORT);

try {
  console.log('\nAttempting MongoDB connection...');
  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  });
  console.log('✓ Connected to MongoDB successfully!');
  await mongoose.disconnect();
  console.log('✓ Disconnected from MongoDB');
  process.exit(0);
} catch (err) {
  console.error('✗ MongoDB Connection Error:', err.message);
  process.exit(1);
}
