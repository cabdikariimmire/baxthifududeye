const { pool } = require('../../config/database');

class QueryBuilder {
  constructor(modelClass, options = {}) {
    this.modelClass = modelClass;
    this.tableName = options.tableName || '';
    this.where = options.where || {};
    this.customWhere = options.customWhere || '';
    this.params = options.params || [];
    this.orderBy = [];
    this.limitVal = null;
    this.offsetVal = null;
    this.selectedFields = '*';
    this.populates = [];
    this.isSingle = Boolean(options.isSingle);
  }

  whereClause(clause, params = []) {
    this.customWhere = clause;
    this.params.push(...params);
    return this;
  }

  sort(sortObj) {
    if (!sortObj) return this;
    if (typeof sortObj === 'string') {
      const parts = sortObj.split(/\s+/).filter(Boolean);
      for (const p of parts) {
        if (p.startsWith('-')) {
          this.orderBy.push(`${this._toSnakeCase(p.substring(1))} DESC`);
        } else {
          this.orderBy.push(`${this._toSnakeCase(p)} ASC`);
        }
      }
    } else if (typeof sortObj === 'object') {
      for (const [key, val] of Object.entries(sortObj)) {
        const dir = (val === -1 || val === 'desc' || val === 'DESC') ? 'DESC' : 'ASC';
        this.orderBy.push(`${this._toSnakeCase(key)} ${dir}`);
      }
    }
    return this;
  }

  skip(n) {
    if (n !== undefined && n !== null) {
      this.offsetVal = Math.max(0, parseInt(n, 10));
    }
    return this;
  }

  limit(n) {
    if (n !== undefined && n !== null) {
      this.limitVal = Math.max(1, parseInt(n, 10));
    }
    return this;
  }

  select(fields) {
    if (fields && typeof fields === 'string') {
      const fieldList = fields.split(/\s+/).filter(Boolean);
      this.selectedFieldList = fieldList;
      if (!fieldList.includes('topics')) {
        this.skipTopics = true;
      }
    }
    return this;
  }

  populate(field, selectFields = '') {
    if (field) {
      this.populates.push({ field, select: selectFields });
    }
    return this;
  }

  lean() {
    return this;
  }

  _toSnakeCase(str) {
    if (str === '_id' || str === 'id') return 'id';
    if (str === 'ip') return 'ip_address';
    let clean = str.replace(/\./g, '_');
    if (clean === 'cover_title') return 'title';
    return clean.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
  }

  _buildWhereClause(queryParams) {
    let whereSql = '';
    for (const [key, value] of Object.entries(this.where)) {
      if (value === undefined) continue;
      const col = this._toSnakeCase(key);

      if (key === '$or' && Array.isArray(value)) {
        const orClauses = [];
        for (const item of value) {
          for (const [orKey, orVal] of Object.entries(item)) {
            const orCol = this._toSnakeCase(orKey);
            if (orVal && typeof orVal === 'object' && orVal.$regex) {
              const pattern = typeof orVal.$regex === 'string' ? orVal.$regex : (orVal.$regex.source || String(orVal.$regex));
              orClauses.push(`${orCol} LIKE ?`);
              queryParams.push(`%${pattern}%`);
            } else if (orVal && orVal.$in && Array.isArray(orVal.$in)) {
              const inVal = orVal.$in[0];
              const pat = inVal instanceof RegExp ? inVal.source : String(inVal);
              orClauses.push(`${orCol} LIKE ?`);
              queryParams.push(`%${pat}%`);
            } else {
              orClauses.push(`${orCol} = ?`);
              queryParams.push(orVal);
            }
          }
        }
        if (orClauses.length > 0) {
          whereSql += ` AND (${orClauses.join(' OR ')})`;
        }
        continue;
      }

      if (value === null) {
        whereSql += ` AND ${col} IS NULL`;
      } else if (typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
        if (value.$regex !== undefined) {
          const pattern = typeof value.$regex === 'string' ? value.$regex : (value.$regex.source || String(value.$regex));
          whereSql += ` AND ${col} LIKE ?`;
          queryParams.push(`%${pattern}%`);
        }
        if (value.$gte !== undefined) {
          whereSql += ` AND ${col} >= ?`;
          queryParams.push(value.$gte);
        }
        if (value.$lte !== undefined) {
          whereSql += ` AND ${col} <= ?`;
          queryParams.push(value.$lte);
        }
        if (value.$gt !== undefined) {
          whereSql += ` AND ${col} > ?`;
          queryParams.push(value.$gt);
        }
        if (value.$lt !== undefined) {
          whereSql += ` AND ${col} < ?`;
          queryParams.push(value.$lt);
        }
        if (value.$ne !== undefined) {
          if (value.$ne === null) {
            whereSql += ` AND ${col} IS NOT NULL`;
          } else {
            whereSql += ` AND (${col} != ? OR ${col} IS NULL)`;
            queryParams.push(value.$ne);
          }
        }
        if (value.$in && Array.isArray(value.$in)) {
          if (value.$in.length === 0) {
            whereSql += ` AND 1=0`;
          } else {
            const placeholders = value.$in.map(() => '?').join(', ');
            whereSql += ` AND ${col} IN (${placeholders})`;
            queryParams.push(...value.$in);
          }
        }
        if (value.$nin && Array.isArray(value.$nin)) {
          if (value.$nin.length > 0) {
            const placeholders = value.$nin.map(() => '?').join(', ');
            whereSql += ` AND (${col} NOT IN (${placeholders}) OR ${col} IS NULL)`;
            queryParams.push(...value.$nin);
          }
        }
      } else {
        whereSql += ` AND ${col} = ?`;
        queryParams.push(value);
      }
    }

    if (this.customWhere) {
      whereSql += ` AND (${this.customWhere})`;
    }

    return whereSql;
  }

  async count() {
    const queryParams = [...this.params];
    let sql = `SELECT COUNT(*) as count FROM ${this.tableName} WHERE 1=1`;
    sql += this._buildWhereClause(queryParams);
    const [rows] = await pool.query(sql, queryParams);
    return rows[0]?.count ? parseInt(rows[0].count, 10) : 0;
  }

  async exec() {
    let sql = `SELECT * FROM ${this.tableName} WHERE 1=1`;
    const queryParams = [...this.params];
    sql += this._buildWhereClause(queryParams);

    if (this.orderBy.length > 0) {
      sql += ` ORDER BY ${this.orderBy.join(', ')}`;
    }

    if (this.limitVal) {
      sql += ` LIMIT ?`;
      queryParams.push(this.limitVal);
      if (this.offsetVal) {
        sql += ` OFFSET ?`;
        queryParams.push(this.offsetVal);
      }
    } else if (this.isSingle) {
      sql += ` LIMIT 1`;
    }

    const [rows] = await pool.query(sql, queryParams);

    if (this.isSingle && rows.length === 0) {
      return null;
    }

    let results = [];
    if (this.skipTopics) {
      results = rows.map(r => new this.modelClass(r));
    } else if (this.modelClass._hydrate) {
      for (const row of rows) {
        results.push(await this.modelClass._hydrate(row));
      }
    } else if (this.modelClass._fromRow) {
      results = rows.map(r => this.modelClass._fromRow(r));
    } else {
      results = rows.map(r => new this.modelClass(r));
    }

    // Populate relations
    if (this.populates.length > 0 && results.length > 0) {
      await this._populateResults(results);
    }

    return this.isSingle ? results[0] : results;
  }

  async _populateResults(items) {
    for (const pop of this.populates) {
      const field = pop.field;
      if (field === 'userId' || field === 'uploadedBy' || field === 'lastEditedBy' || field === 'publishedBy') {
        const ids = [...new Set(items.map(it => (typeof it[field] === 'string' ? it[field] : (it[field]?.id || it[field]?._id))).filter(Boolean))];
        if (ids.length > 0) {
          const placeholders = ids.map(() => '?').join(', ');
          const [userRows] = await pool.query(`SELECT id, name, email, role, status FROM users WHERE id IN (${placeholders})`, ids);
          const userMap = new Map();
          for (const u of userRows) {
            userMap.set(u.id, { _id: u.id, id: u.id, name: u.name, email: u.email, role: u.role, status: u.status });
          }
          for (const it of items) {
            const rawId = typeof it[field] === 'string' ? it[field] : (it[field]?.id || it[field]?._id);
            if (rawId && userMap.has(rawId)) {
              it[field] = userMap.get(rawId);
            }
          }
        }
      } else if (field === 'researchId') {
        const ids = [...new Set(items.map(it => (typeof it.researchId === 'string' ? it.researchId : (it.researchId?.id || it.researchId?._id))).filter(Boolean))];
        if (ids.length > 0) {
          const placeholders = ids.map(() => '?').join(', ');
          const [researchRows] = await pool.query(`SELECT id, title, status FROM researches WHERE id IN (${placeholders})`, ids);
          const rMap = new Map();
          for (const r of researchRows) {
            rMap.set(r.id, { _id: r.id, id: r.id, title: r.title, status: r.status });
          }
          for (const it of items) {
            const rawId = typeof it.researchId === 'string' ? it.researchId : (it.researchId?.id || it.researchId?._id);
            if (rawId && rMap.has(rawId)) {
              it.researchId = rMap.get(rawId);
            }
          }
        }
      }
    }
  }

  then(onResolve, onReject) {
    return this.exec().then(onResolve, onReject);
  }

  catch(onReject) {
    return this.exec().catch(onReject);
  }
}

module.exports = QueryBuilder;
