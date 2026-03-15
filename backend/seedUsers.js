const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const User = require('./models/User');
const Mechanic = require('./models/Mechanic');

const seedUsers = async () => {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('🔗 Connected to MongoDB');

    // Clear existing users (optional - remove if you want to keep existing data)
    // await User.deleteMany({});
    // await Mechanic.deleteMany({});
    // console.log('🧹 Cleared existing users');

    // Check if admin user exists
    let existingAdmin = await User.findOne({ username: 'admin' });
    if (!existingAdmin) {
      // Create admin user
      const adminUser = await User.create({
        username: 'admin',
        email: 'admin@mechtrack.com',
        password: 'Admin@123',
        firstName: 'System',
        lastName: 'Administrator',
        role: 'admin',
        status: 'active'
      });
      console.log('✅ Admin user created');
    } else {
      // Update existing admin to ensure it's active and update password
      const adminHash = await bcrypt.hash('Admin@123', 12);
      await User.updateOne({ username: 'admin' }, { status: 'active', password: adminHash });
      console.log('ℹ️  Admin user already exists - activated and password updated');
    }

    // Check if mechanic user exists
    const existingMechanic = await User.findOne({ username: 'mechanic' });
    if (!existingMechanic) {
      // Create mechanic user
      const mechanicUser = await User.create({
        username: 'mechanic',
        email: 'mechanic@mechtrack.com',
        password: 'Mechanic@123',
        firstName: 'John',
        lastName: 'Mechanic',
        role: 'mechanic',
        status: 'active'
      });

      // Create mechanic profile
      const mechanicProfile = await Mechanic.create({
        firstName: 'John',
        lastName: 'Mechanic',
        email: 'mechanic@mechtrack.com',
        phone: '+1234567890',
        address: {
          street: '123 Main St',
          city: 'Anytown',
          province: 'ST',
          postalCode: '12345',
          country: 'USA'
        },
        user: mechanicUser._id,
        employeeId: 'MEC001',
        joiningDate: new Date(),
        hourlyRate: 25,
        totalExperience: 2,
        skills: [{
          name: 'Engine Repair',
          level: 'Intermediate',
          yearsOfExperience: 2
        }],
        emergencyContact: {
          name: 'Jane Doe',
          relationship: 'Spouse',
          phone: '+1234567891'
        },
        status: 'Active'
      });

      // Link mechanic profile to user
      mechanicUser.mechanicProfile = mechanicProfile._id;
      await mechanicUser.save();

      console.log('✅ Mechanic user and profile created');
    } else {
      // Update existing mechanic password
      const mechanicHash = await bcrypt.hash('Mechanic@123', 12);
      await User.updateOne({ username: 'mechanic' }, { password: mechanicHash });
      
      // Check if mechanic profile exists, create if not
      const existingMechanicProfile = await Mechanic.findOne({ user: existingMechanic._id });
      if (!existingMechanicProfile) {
        const mechanicProfile = await Mechanic.create({
          firstName: 'John',
          lastName: 'Mechanic',
          email: 'mechanic@mechtrack.com',
          phone: '+1234567890',
          address: {
            street: '123 Main St',
            city: 'Anytown',
            province: 'ST',
            postalCode: '12345',
            country: 'USA'
          },
          user: existingMechanic._id,
          employeeId: 'MEC001',
          joiningDate: new Date(),
          hourlyRate: 25,
          totalExperience: 2,
          skills: [{
            name: 'Engine Repair',
            level: 'Intermediate',
            yearsOfExperience: 2
          }],
          emergencyContact: {
            name: 'Jane Doe',
            relationship: 'Spouse',
            phone: '+1234567891'
          },
          status: 'Active'
        });
        
        // Link mechanic profile to user
        existingMechanic.mechanicProfile = mechanicProfile._id;
        await existingMechanic.save();
        
        console.log('ℹ️  Mechanic user already exists - password updated and profile created');
      } else {
        console.log('ℹ️  Mechanic user already exists - password updated');
      }
    }

    console.log('');
    console.log('🎉 Database seeding completed!');
    console.log('');
    console.log('Demo Credentials:');
    console.log('👑 Admin: username=admin, password=Admin@123');
    console.log('🔧 Mechanic: username=mechanic, password=Mechanic@123');
    
  } catch (error) {
    console.error('❌ Error seeding database:', error.message);
  } finally {
    mongoose.connection.close();
    console.log('🔌 Database connection closed');
  }
};

seedUsers();