const config = require('../config/env');
module.exports = config.dbDriver === 'mysql'
  ? require('./mysql/BorderModel')
  : require('./mongo/BorderModel');
