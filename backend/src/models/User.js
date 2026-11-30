const config = require('../config/env');
module.exports = config.dbDriver === 'mysql'
  ? require('./mysql/UserModel')
  : require('./mongo/UserModel');
