const config = require('../config/env');
module.exports = config.dbDriver === 'mysql'
  ? require('./mysql/MediaModel')
  : require('./mongo/MediaModel');
