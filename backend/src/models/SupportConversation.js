const config = require('../config/env');
module.exports = config.dbDriver === 'mysql'
  ? require('./mysql/SupportConversationModel')
  : require('./mongo/SupportConversationModel');
