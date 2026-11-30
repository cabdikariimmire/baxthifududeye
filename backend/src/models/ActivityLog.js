const config = require('../config/env');
module.exports = config.dbDriver === 'mysql'
  ? require('./mysql/ActivityLogModel')
  : require('./mongo/ActivityLogModel');
