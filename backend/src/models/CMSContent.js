const config = require('../config/env');
module.exports = config.dbDriver === 'mysql'
  ? require('./mysql/CMSContentModel')
  : require('./mongo/CMSContentModel');
