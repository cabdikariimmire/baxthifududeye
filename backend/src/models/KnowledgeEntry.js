const config = require('../config/env');
module.exports = config.dbDriver === 'mysql'
  ? require('./mysql/KnowledgeEntryModel')
  : require('./mongo/KnowledgeEntryModel');
