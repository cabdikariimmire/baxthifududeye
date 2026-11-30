const config = require('../config/env');
module.exports = config.dbDriver === 'mysql'
  ? require('./mysql/SiteSettingsModel')
  : require('./mongo/SiteSettingsModel');
