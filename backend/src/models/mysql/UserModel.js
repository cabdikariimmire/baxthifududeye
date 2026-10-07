const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { pool } = require('../../config/database');
const QueryBuilder = require('./QueryBuilder');

class UserModel {
  constructor(data = {}) {
    this._id = data.id || data._id || crypto.randomUUID();
    this.id = this._id;
    this.clerkId = data.clerk_id !== undefined ? data.clerk_id : (data.clerkId || null);
    this.name = data.name || 'باحث أكاديمي';
    this.email = (data.email || '').toLowerCase().trim();
    this.passwordHash = data.password_hash !== undefined ? data.password_hash : (data.passwordHash || null);
    this.role = data.role || 'user';
    this.status = data.status || 'active';
    this.emailVerified = data.email_verified !== undefined ? Boolean(data.email_verified) : Boolean(data.emailVerified);
    this.emailVerificationTokenHash = data.email_verification_token_hash !== undefined 
      ? data.email_verification_token_hash 
      : (data.emailVerificationTokenHash || null);
    this.emailVerificationExpires = data.email_verification_expires 
      ? new Date(data.email_verification_expires) 
      : (data.emailVerificationExpires ? new Date(data.emailVerificationExpires) : null);
    this.passwordResetTokenHash = data.password_reset_token_hash !== undefined 
      ? data.password_reset_token_hash 
      : (data.passwordResetTokenHash || null);
    this.passwordResetExpires = data.password_reset_expires 
      ? new Date(data.password_reset_expires) 
      : (data.passwordResetExpires ? new Date(data.passwordResetExpires) : null);
    this.createdAt = data.created_at ? new Date(data.created_at) : (data.createdAt || new Date());
    this.updatedAt = data.updated_at ? new Date(data.updated_at) : (data.updatedAt || new Date());
  }

  static _fromRow(row) {
    if (!row) return null;
    return new UserModel(row);
  }

  static async hashPassword(plainPassword) {
    const salt = await bcrypt.genSalt(10);
    return bcrypt.hash(plainPassword, salt);
  }

  async comparePassword(candidatePassword) {
    if (!this.passwordHash) return false;
    return bcrypt.compare(candidatePassword, this.passwordHash);
  }

  createEmailVerificationToken() {
    const verificationToken = crypto.randomBytes(32).toString('hex');
    this.emailVerificationTokenHash = crypto
      .createHash('sha256')
      .update(verificationToken)
      .digest('hex');
    this.emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return verificationToken;
  }

  createPasswordResetToken() {
    const resetToken = crypto.randomBytes(32).toString('hex');
    this.passwordResetTokenHash = crypto
      .createHash('sha256')
      .update(resetToken)
      .digest('hex');
    this.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000);
    return resetToken;
  }

  async save() {
    this.updatedAt = new Date();
    const query = `
      INSERT INTO users (
        id, clerk_id, name, email, password_hash, role, status,
        email_verified, email_verification_token_hash, email_verification_expires,
        password_reset_token_hash, password_reset_expires, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        clerk_id = VALUES(clerk_id),
        name = VALUES(name),
        email = VALUES(email),
        password_hash = VALUES(password_hash),
        role = VALUES(role),
        status = VALUES(status),
        email_verified = VALUES(email_verified),
        email_verification_token_hash = VALUES(email_verification_token_hash),
        email_verification_expires = VALUES(email_verification_expires),
        password_reset_token_hash = VALUES(password_reset_token_hash),
        password_reset_expires = VALUES(password_reset_expires),
        updated_at = VALUES(updated_at)
    `;

    await pool.query(query, [
      this.id,
      this.clerkId,
      this.name,
      this.email,
      this.passwordHash,
      this.role,
      this.status,
      this.emailVerified ? 1 : 0,
      this.emailVerificationTokenHash,
      this.emailVerificationExpires,
      this.passwordResetTokenHash,
      this.passwordResetExpires,
      this.createdAt,
      this.updatedAt
    ]);

    return this;
  }

  toJSON() {
    return {
      _id: this.id,
      id: this.id,
      clerkId: this.clerkId,
      name: this.name,
      email: this.email,
      role: this.role,
      status: this.status,
      emailVerified: this.emailVerified,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };
  }

  static findById(id) {
    if (!id) {
      return new QueryBuilder(UserModel, { tableName: 'users', where: { id: '__none__' }, isSingle: true });
    }
    return new QueryBuilder(UserModel, { tableName: 'users', where: { id }, isSingle: true });
  }

  static findOne(queryObj = {}) {
    return new QueryBuilder(UserModel, { tableName: 'users', where: queryObj, isSingle: true });
  }

  static find(queryObj = {}) {
    return new QueryBuilder(UserModel, { tableName: 'users', where: queryObj, isSingle: false });
  }

  static async countDocuments(queryObj = {}) {
    const qb = new QueryBuilder(UserModel, { tableName: 'users', where: queryObj });
    return qb.count();
  }

  static async deleteMany(queryObj = {}) {
    if (queryObj.email && queryObj.email.$in && Array.isArray(queryObj.email.$in)) {
      const emails = queryObj.email.$in;
      if (emails.length > 0) {
        const placeholders = emails.map(() => '?').join(', ');
        await pool.query(`DELETE FROM users WHERE email IN (${placeholders})`, emails);
      }
    } else {
      await pool.query('DELETE FROM users WHERE 1=1');
    }
  }

  static async updateMany(filter = {}, updateDoc = {}) {
    const qb = new QueryBuilder(UserModel, { tableName: 'users', where: filter });
    const queryParams = [...qb.params];
    const whereClause = qb._buildWhereClause(queryParams);
    const setClauses = [];
    const updateParams = [];
    for (const [key, val] of Object.entries(updateDoc)) {
      setClauses.push(`\`${key}\` = ?`);
      updateParams.push(val);
    }
    if (setClauses.length === 0) return { modifiedCount: 0 };
    const sql = `UPDATE users SET ${setClauses.join(', ')} WHERE 1=1 ${whereClause}`;
    const [result] = await pool.query(sql, [...updateParams, ...queryParams]);
    return { modifiedCount: result.affectedRows };
  }

  static async updateOne(filter = {}, updateDoc = {}) {
    return this.updateMany(filter, updateDoc);
  }

  static async aggregate(pipeline = []) {
    return [];
  }

  static async create(data) {
    const user = new UserModel(data);
    if (data.password && !user.passwordHash) {
      user.passwordHash = await UserModel.hashPassword(data.password);
    }
    await user.save();
    return user;
  }

  static async findByIdAndUpdate(id, updateData, options = {}) {
    const user = await UserModel.findById(id);
    if (!user) return null;

    if (updateData.name !== undefined) user.name = updateData.name;
    if (updateData.email !== undefined) user.email = updateData.email.toLowerCase().trim();
    if (updateData.role !== undefined) user.role = updateData.role;
    if (updateData.status !== undefined) user.status = updateData.status;
    if (updateData.emailVerified !== undefined) user.emailVerified = Boolean(updateData.emailVerified);
    if (updateData.passwordHash !== undefined) user.passwordHash = updateData.passwordHash;
    if (updateData.password !== undefined) {
      user.passwordHash = await UserModel.hashPassword(updateData.password);
    }

    await user.save();
    return user;
  }

  static async findByIdAndDelete(id) {
    const user = await UserModel.findById(id);
    if (!user) return null;
    await pool.query('DELETE FROM users WHERE id = ?', [id]);
    return user;
  }
}

module.exports = UserModel;
