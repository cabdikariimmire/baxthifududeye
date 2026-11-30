const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Research = require('../src/models/Research');

(async () => {
  try {
    await connectDB();

    console.log('=== USERS INSPECTION ===');
    const users = await User.find().select('_id clerkId email name role status').lean();
    console.log(`Total users: ${users.length}`);
    users.forEach(u => {
      console.log(`- ID: ${u._id}, Clerk: ${u.clerkId || 'N/A'}, Email: ${u.email}, Name: ${u.name}, Role: ${u.role}, Status: ${u.status}`);
    });

    console.log('\n=== RESEARCHES INSPECTION ===');
    const researches = await Research.find().select('_id userId title currentStep status').lean();
    console.log(`Total researches: ${researches.length}`);
    const userIds = [...new Set(researches.map(r => String(r.userId)))];
    console.log(`Unique userIds in researches: ${userIds.length}`);
    userIds.forEach(uid => {
      const count = researches.filter(r => String(r.userId) === uid).length;
      const user = users.find(u => String(u._id) === uid);
      console.log(`- User ID ${uid} (${user ? user.email : 'ORPHAN/UNKNOWN'}): ${count} researches`);
    });

    console.log('\n=== COLLECTIONS DOCUMENT COUNTS ===');
    const collections = await mongoose.connection.db.listCollections().toArray();
    for (const c of collections) {
      const count = await mongoose.connection.db.collection(c.name).countDocuments();
      console.log(`- ${c.name}: ${count} documents`);
    }
  } catch (err) {
    console.error('Error during inspection:', err);
  } finally {
    await disconnectDB();
    process.exit(0);
  }
})();
