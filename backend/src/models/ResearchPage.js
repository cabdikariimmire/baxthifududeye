const config = require('../config/env');
module.exports = config.dbDriver === 'mysql'
  ? require('./mysql/ResearchModel')
  : require('./mongo/ResearchModel');
