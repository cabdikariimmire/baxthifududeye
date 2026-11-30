const config = require('../config/env');
module.exports = config.dbDriver === 'mysql'
  ? require('./mysql/TemplateModel')
  : require('./mongo/TemplateModel');
