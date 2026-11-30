const fs = require('fs');
const path = require('path');

const models = {
  'User.js': 'UserModel',
  'Research.js': 'ResearchModel',
  'ResearchPage.js': 'ResearchModel',
  'ActivityLog.js': 'ActivityLogModel',
  'AILog.js': 'AILogModel',
  'AISettings.js': 'AISettingsModel',
  'Border.js': 'BorderModel',
  'CMSContent.js': 'CMSContentModel',
  'KnowledgeEntry.js': 'KnowledgeEntryModel',
  'Media.js': 'MediaModel',
  'SiteSettings.js': 'SiteSettingsModel',
  'SupportConversation.js': 'SupportConversationModel',
  'Template.js': 'TemplateModel',
  'Payment.js': 'PaymentModel'
};

const modelsDir = path.join(__dirname, '../src/models');
for (const [file, modelName] of Object.entries(models)) {
  const filePath = path.join(modelsDir, file);
  fs.writeFileSync(filePath, `module.exports = require('./mysql/${modelName}');\n`, 'utf8');
  console.log(`Updated ${file} -> ./mysql/${modelName}`);
}

