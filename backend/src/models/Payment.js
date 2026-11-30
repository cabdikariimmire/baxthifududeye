const config = require('../config/env');
module.exports = config.dbDriver === 'mysql'
  ? require('./mysql/PaymentModel')
  : require('./mongo/PaymentModel');
