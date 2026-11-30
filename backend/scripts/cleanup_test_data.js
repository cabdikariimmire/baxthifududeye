const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Research = require('../src/models/Research');
const ActivityLog = require('../src/models/ActivityLog');

const runCleanup = async () => {
  try {
    await connectDB();

    console.log('=====================================================');
    console.log('  STARTING TARGETED TEST / DEV DATA CLEANUP (MongoDB)');
    console.log('=====================================================');

    const testUsers = await User.find({
      $or: [
        { email: /@example\.com$/i },
        { email: /@test\.com$/i },
        { email: /@system\.test$/i },
        { email: /^test/i },
        { email: /^researcher_/i },
        { email: /^scholar_/i },
        { email: /^qa\./i },
        { email: /^apitest_/i }
      ]
    }).select('_id email');

    console.log(`Identified ${testUsers.length} test user records for cleanup.`);

    if (testUsers.length > 0) {
      const ids = testUsers.map(u => u._id);

      const delResearches = await Research.deleteMany({ userId: { $in: ids } });
      console.log(`Deleted ${delResearches.deletedCount} test researches.`);

      const delLogs = await ActivityLog.deleteMany({ userId: { $in: ids } });
      console.log(`Deleted ${delLogs.deletedCount} test activity logs.`);

      const delUsers = await User.deleteMany({ _id: { $in: ids } });
      console.log(`Deleted ${delUsers.deletedCount} test users.`);
    }

    console.log('Cleanup completed successfully.');
  } catch (err) {
    console.error('Error during cleanup:', err.message);
  } finally {
    await disconnectDB();
    process.exit(0);
  }
};

runCleanup();
