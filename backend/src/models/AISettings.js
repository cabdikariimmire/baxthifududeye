const config = require('../config/env');
module.exports = config.dbDriver === 'mysql'
  ? require('./mysql/AISettingsModel')
  : require('./mongo/AISettingsModel');
