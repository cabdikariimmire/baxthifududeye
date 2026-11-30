const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');

(async () => {
  try {
    await connectDB();
    const clerkPlaceholders = await User.find({ email: /@clerk\.user$/ }).lean();
    console.log('CLERK PLACEHOLDER USERS COUNT:', clerkPlaceholders.length);
    clerkPlaceholders.forEach(u => console.log(`ID: ${u._id} | Email: ${u.email} | ClerkId: ${u.clerkId}`));
  } catch (err) {
    console.error(err);
  } finally {
    await disconnectDB();
    process.exit(0);
  }
})();

