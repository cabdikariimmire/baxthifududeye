/**
 * AI Academic Research Assistant - Super Admin Creation Script
 * Usage:
 *   npm run create-super-admin -- user@example.com
 *   or: node scripts/createSuperAdmin.js user@example.com
 */
require('dotenv').config();
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const ActivityLog = require('../src/models/ActivityLog');

const emailArg = process.argv[2] ? process.argv[2].trim().toLowerCase() : null;

if (!emailArg) {
  console.error('\n❌ خطأ: يرجى تحديد البريد الإلكتروني للمسؤول.');
  console.error('الاستخدام: npm run create-super-admin -- admin@example.com\n');
  process.exit(1);
}

(async () => {
  try {
    await connectDB();

    let user = await User.findOne({ email: emailArg });

    if (user) {
      const prevRole = user.role;
      user.role = 'super_admin';
      user.status = 'active';
      user.emailVerified = true;
      await user.save();

      console.log(`\n✅ تم ترقية المستخدم بنجاح إلى Super Admin!`);
      console.log(`- الاسم: ${user.name}`);
      console.log(`- البريد الإلكتروني: ${user.email}`);
      console.log(`- الدور السابق: ${prevRole}`);
      console.log(`- الدور الحالي: ${user.role}`);
      console.log(`- الحالة: ${user.status}\n`);

      await ActivityLog.record({
        userId: user._id,
        userName: user.name,
        userEmail: user.email,
        action: 'role_changed',
        details: `CLI: تم ترقية المستخدم (${user.email}) إلى Super Admin بنجاح.`
      });
    } else {
      user = await User.create({
        name: 'مدير النظام الرئيسي',
        email: emailArg,
        role: 'super_admin',
        status: 'active',
        emailVerified: true
      });

      console.log(`\n✅ تم إنشاء حساب Super Admin جديد مسبقاً!`);
      console.log(`- الاسم: ${user.name}`);
      console.log(`- البريد الإلكتروني: ${user.email}`);
      console.log(`- المعرف (ID): ${user._id}`);
      console.log(`- الدور: ${user.role}\n`);

      await ActivityLog.record({
        userId: user._id,
        userName: user.name,
        userEmail: user.email,
        action: 'user_created',
        details: `CLI: تم إنشاء حساب مدير رئيسي جديد (${user.email}) مسبقاً.`
      });
    }

    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error('❌ فشل في تنفيذ العملية:', err.message);
    process.exit(1);
  }
})();
