-- ====================================================================
-- Academic Research Platform — MySQL 8.0 / MariaDB Database Schema
-- ====================================================================

-- 1. USERS
CREATE TABLE IF NOT EXISTS users (
  id              CHAR(36) PRIMARY KEY,
  clerk_id        VARCHAR(255) UNIQUE,
  name            VARCHAR(255) NOT NULL DEFAULT 'باحث أكاديمي',
  email           VARCHAR(255) NOT NULL UNIQUE,
  password_hash   VARCHAR(255),
  role            ENUM('user', 'admin', 'super_admin', 'editor') NOT NULL DEFAULT 'user',
  status          ENUM('active', 'suspended') NOT NULL DEFAULT 'active',
  email_verified  BOOLEAN NOT NULL DEFAULT FALSE,
  email_verification_token_hash VARCHAR(255),
  email_verification_expires    DATETIME,
  password_reset_token_hash     VARCHAR(255),
  password_reset_expires        DATETIME,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_clerk_id (clerk_id),
  INDEX idx_email (email),
  INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. RESEARCHES
CREATE TABLE IF NOT EXISTS researches (
  id              CHAR(36) PRIMARY KEY,
  user_id         CHAR(36) NOT NULL,
  title           VARCHAR(500) NOT NULL DEFAULT '',
  current_step    INT NOT NULL DEFAULT 1,
  status          ENUM('draft', 'active', 'structure_review', 'in_progress', 'ready', 'exported', 'archived') NOT NULL DEFAULT 'draft',
  -- Cover fields
  cover_country       VARCHAR(255),
  cover_university    VARCHAR(255),
  cover_college       VARCHAR(255),
  cover_department    VARCHAR(255),
  cover_subject       VARCHAR(255),
  cover_student_name  VARCHAR(255),
  cover_level         VARCHAR(255),
  cover_supervisor    VARCHAR(255),
  cover_academic_year VARCHAR(100),
  cover_gregorian_year VARCHAR(100),
  cover_badge_color   VARCHAR(20) DEFAULT '#38761d',
  cover_logo          VARCHAR(500),
  cover_border_id     VARCHAR(100),
  -- Formatting
  font_family         VARCHAR(100) DEFAULT 'Amiri',
  font_size           INT DEFAULT 16,
  line_height         DECIMAL(3,1) DEFAULT 1.8,
  template_id         VARCHAR(100) DEFAULT 'template-default-a4',
  border_id           VARCHAR(100) DEFAULT 'none',
  -- JSON fields
  cover               LONGTEXT,
  introduction        LONGTEXT,
  conclusion          LONGTEXT,
  structure           LONGTEXT,
  `references`        LONGTEXT,
  toc                 LONGTEXT,
  document_metadata   LONGTEXT,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_status (status),
  INDEX idx_updated (updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. TOPICS
CREATE TABLE IF NOT EXISTS topics (
  id              CHAR(36) PRIMARY KEY,
  research_id     CHAR(36) NOT NULL,
  topic_id        VARCHAR(255) NOT NULL,
  h1_title        VARCHAR(500),
  sort_order      INT NOT NULL DEFAULT 0,
  raw_content     LONGTEXT,
  blocks          LONGTEXT,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (research_id) REFERENCES researches(id) ON DELETE CASCADE,
  UNIQUE INDEX idx_research_topic (research_id, topic_id),
  INDEX idx_sort (research_id, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. FOOTNOTES
CREATE TABLE IF NOT EXISTS footnotes (
  id              CHAR(36) PRIMARY KEY,
  topic_id        CHAR(36) NOT NULL,
  research_id     CHAR(36) NOT NULL,
  `number`        INT NOT NULL,
  marker          VARCHAR(20),
  `text`          TEXT NOT NULL,
  sort_order      INT NOT NULL DEFAULT 0,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE,
  FOREIGN KEY (research_id) REFERENCES researches(id) ON DELETE CASCADE,
  INDEX idx_topic (topic_id),
  INDEX idx_research (research_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. AI SETTINGS
CREATE TABLE IF NOT EXISTS ai_settings (
  id              CHAR(36) PRIMARY KEY,
  provider        VARCHAR(100) NOT NULL DEFAULT 'openrouter',
  model           VARCHAR(255) NOT NULL DEFAULT 'nvidia/llama-3.1-nemotron-70b-instruct:free',
  custom_api_key  VARCHAR(500),
  temperature     DECIMAL(3,2) DEFAULT 0.10,
  active          BOOLEAN NOT NULL DEFAULT TRUE,
  updated_by      CHAR(36),
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. AI LOGS
CREATE TABLE IF NOT EXISTS ai_logs (
  id              CHAR(36) PRIMARY KEY,
  user_id         CHAR(36),
  research_id     CHAR(36),
  provider        VARCHAR(100),
  model           VARCHAR(255),
  task            VARCHAR(100),
  prompt_summary  TEXT,
  duration_ms     INT,
  status          ENUM('success', 'error') DEFAULT 'success',
  error_message   TEXT,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user (user_id),
  INDEX idx_research (research_id),
  INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. ACTIVITY LOGS
CREATE TABLE IF NOT EXISTS activity_logs (
  id              CHAR(36) PRIMARY KEY,
  user_id         CHAR(36),
  user_name       VARCHAR(255),
  user_email      VARCHAR(255),
  action          VARCHAR(100) NOT NULL,
  target_id       VARCHAR(255),
  details         TEXT,
  ip_address      VARCHAR(45),
  user_agent      TEXT,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user (user_id),
  INDEX idx_action (action),
  INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. CMS CONTENTS
CREATE TABLE IF NOT EXISTS cms_contents (
  id              CHAR(36) PRIMARY KEY,
  slug            VARCHAR(100) NOT NULL UNIQUE,
  title           VARCHAR(255),
  content         LONGTEXT,
  draft_content   LONGTEXT,
  status          ENUM('draft', 'published') DEFAULT 'draft',
  published_at    DATETIME,
  published_by    CHAR(36),
  last_edited_by  CHAR(36),
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE INDEX idx_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. SITE SETTINGS
CREATE TABLE IF NOT EXISTS site_settings (
  id                  CHAR(36) PRIMARY KEY,
  website_name        VARCHAR(255) DEFAULT 'مساعد البحث الأكاديمي',
  website_subtitle    VARCHAR(500) DEFAULT 'من الفكرة إلى البحث المتكامل',
  logo                VARCHAR(500),
  favicon             VARCHAR(500),
  default_language    VARCHAR(10) DEFAULT 'ar',
  timezone            VARCHAR(50) DEFAULT 'Asia/Riyadh',
  brand               LONGTEXT,
  contact             LONGTEXT,
  system              LONGTEXT,
  tutorial_videos     LONGTEXT,
  support_settings    LONGTEXT,
  pdf_payment         LONGTEXT,
  created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. MEDIA
CREATE TABLE IF NOT EXISTS media (
  id              CHAR(36) PRIMARY KEY,
  filename        VARCHAR(500) NOT NULL,
  original_name   VARCHAR(500),
  url             VARCHAR(500),
  path            VARCHAR(1000),
  mime_type       VARCHAR(100),
  size            BIGINT,
  type            ENUM('image', 'video', 'document') DEFAULT 'document',
  uploaded_by     CHAR(36),
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_type (type),
  INDEX idx_uploaded_by (uploaded_by)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. KNOWLEDGE ENTRIES
CREATE TABLE IF NOT EXISTS knowledge_entries (
  id              CHAR(36) PRIMARY KEY,
  title           VARCHAR(500) NOT NULL,
  category        VARCHAR(100) DEFAULT 'general',
  question        TEXT NOT NULL,
  answer          TEXT NOT NULL,
  keywords        LONGTEXT,
  related_video   VARCHAR(100) DEFAULT 'none',
  priority        INT DEFAULT 0,
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_category (category),
  INDEX idx_active_priority (is_active, priority)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. SUPPORT CONVERSATIONS
CREATE TABLE IF NOT EXISTS support_conversations (
  id              CHAR(36) PRIMARY KEY,
  user_id         CHAR(36),
  guest_id        VARCHAR(255),
  user_name       VARCHAR(255),
  user_email      VARCHAR(255),
  research_id     CHAR(36),
  current_step    VARCHAR(255),
  current_page    VARCHAR(255),
  current_context LONGTEXT,
  status          ENUM('open', 'waiting_admin', 'active', 'resolved') DEFAULT 'open',
  messages        LONGTEXT,
  last_message_at DATETIME,
  last_message_preview TEXT,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user (user_id),
  INDEX idx_guest (guest_id),
  INDEX idx_status (status),
  INDEX idx_updated (updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. BORDERS
CREATE TABLE IF NOT EXISTS borders (
  id              CHAR(36) PRIMARY KEY,
  name            VARCHAR(255),
  svg_data        LONGTEXT,
  is_active       BOOLEAN DEFAULT TRUE,
  is_default      BOOLEAN DEFAULT FALSE,
  sort_order      INT DEFAULT 0,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. TEMPLATES
CREATE TABLE IF NOT EXISTS templates (
  id              CHAR(36) PRIMARY KEY,
  name            VARCHAR(255),
  config          LONGTEXT,
  is_active       BOOLEAN DEFAULT FALSE,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. PAYMENTS
CREATE TABLE IF NOT EXISTS payments (
  id              CHAR(36) PRIMARY KEY,
  user_id         CHAR(36),
  research_id     CHAR(36),
  amount          DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  currency        VARCHAR(10) DEFAULT 'USD',
  payment_method  VARCHAR(50) DEFAULT 'EVC',
  customer_phone  VARCHAR(50) DEFAULT '',
  reference       VARCHAR(255) UNIQUE,
  provider_ref    VARCHAR(255) DEFAULT '',
  gateway         VARCHAR(50) DEFAULT 'SOOMARPAY',
  status          VARCHAR(50) DEFAULT 'COMPLETED',
  mode            VARCHAR(50) DEFAULT 'SANDBOX',
  metadata        LONGTEXT,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_user (user_id),
  INDEX idx_status (status),
  INDEX idx_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
