-- =========================
-- USERS + AUTH
-- =========================
CREATE TABLE users (
  id                CHAR(26) PRIMARY KEY,          -- ULID
  email             VARCHAR(320) NOT NULL UNIQUE,
  display_name      VARCHAR(200) NOT NULL,
  password_hash     VARCHAR(255) NULL,             -- dla login+pass
  created_at        DATETIME(3) NOT NULL,
  updated_at        DATETIME(3) NOT NULL,
  version           BIGINT NOT NULL DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE user_oauth_identities (
  id                BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  user_id           CHAR(26) NOT NULL,
  provider          ENUM('google') NOT NULL,
  provider_subject  VARCHAR(255) NOT NULL,         -- np. Google "sub"
  created_at        DATETIME(3) NOT NULL,
  UNIQUE KEY uq_provider_subject (provider, provider_subject),
  KEY ix_oauth_user (user_id),
  CONSTRAINT fk_oauth_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE user_settings (
  user_id                 CHAR(26) PRIMARY KEY,
  timezone                VARCHAR(64) NOT NULL DEFAULT 'Europe/Warsaw',
  inbox_default_snooze_time TIME NOT NULL DEFAULT '09:00:00',
  inbox_spoiled_after_days INT NOT NULL DEFAULT 30,
  created_at              DATETIME(3) NOT NULL,
  updated_at              DATETIME(3) NOT NULL,
  version                 BIGINT NOT NULL DEFAULT 0,
  CONSTRAINT fk_settings_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE refresh_tokens (
  id            CHAR(26) PRIMARY KEY,              -- ULID
  user_id       CHAR(26) NOT NULL,
  token_hash    VARCHAR(64) NOT NULL,              -- SHA-256 hash of token
  expires_at    DATETIME(3) NOT NULL,
  created_at    DATETIME(3) NOT NULL,
  revoked_at    DATETIME(3) NULL,                  -- NULL = active, set = revoked
  user_agent    VARCHAR(500) NULL,                 -- dla audytu
  ip_address    VARCHAR(45) NULL,                  -- IPv4/IPv6
  KEY ix_rt_user (user_id),
  KEY ix_rt_token (token_hash),
  KEY ix_rt_expires (expires_at),
  CONSTRAINT fk_rt_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB;

-- =========================
-- WORKSPACES + MEMBERSHIP
-- =========================
CREATE TABLE workspaces (
  id           CHAR(26) PRIMARY KEY,
  name         VARCHAR(200) NOT NULL,
  owner_user_id CHAR(26) NOT NULL,
  created_at   DATETIME(3) NOT NULL,
  updated_at   DATETIME(3) NOT NULL,
  version      BIGINT NOT NULL DEFAULT 0,
  KEY ix_ws_owner (owner_user_id),
  CONSTRAINT fk_ws_owner FOREIGN KEY (owner_user_id) REFERENCES users(id)
) ENGINE=InnoDB;

CREATE TABLE workspace_members (
  workspace_id CHAR(26) NOT NULL,
  user_id      CHAR(26) NOT NULL,
  role         ENUM('owner','member') NOT NULL,
  created_at   DATETIME(3) NOT NULL,
  updated_at   DATETIME(3) NOT NULL,
  version      BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (workspace_id, user_id),
  KEY ix_wm_user (user_id),
  CONSTRAINT fk_wm_ws FOREIGN KEY (workspace_id) REFERENCES workspaces(id),
  CONSTRAINT fk_wm_user FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB;

-- =========================
-- WORKSPACE TEMPLATE (statusy + pola) -> kopia do projektu
-- =========================
CREATE TABLE workspace_templates (
  id           CHAR(26) PRIMARY KEY,
  workspace_id CHAR(26) NOT NULL,
  name         VARCHAR(200) NOT NULL,
  created_at   DATETIME(3) NOT NULL,
  updated_at   DATETIME(3) NOT NULL,
  version      BIGINT NOT NULL DEFAULT 0,
  KEY ix_tpl_ws (workspace_id),
  CONSTRAINT fk_tpl_ws FOREIGN KEY (workspace_id) REFERENCES workspaces(id)
) ENGINE=InnoDB;

-- =========================
-- PROJECTS
-- =========================
CREATE TABLE projects (
  id           CHAR(26) PRIMARY KEY,
  workspace_id CHAR(26) NOT NULL,
  name         VARCHAR(200) NOT NULL,
  color        VARCHAR(16) NULL,                   -- np. '#RRGGBB'
  template_id  CHAR(26) NULL,                      -- z czego skopiowano
  created_at   DATETIME(3) NOT NULL,
  updated_at   DATETIME(3) NOT NULL,
  version      BIGINT NOT NULL DEFAULT 0,
  KEY ix_proj_ws (workspace_id),
  CONSTRAINT fk_proj_ws FOREIGN KEY (workspace_id) REFERENCES workspaces(id),
  CONSTRAINT fk_proj_tpl FOREIGN KEY (template_id) REFERENCES workspace_templates(id)
) ENGINE=InnoDB;

-- =========================
-- STATUSES (per projekt)
-- stage jest core; INBOX nie ma statusId (statusId NULL w inboxie)
-- =========================
CREATE TABLE project_statuses (
  id           CHAR(26) PRIMARY KEY,
  project_id   CHAR(26) NOT NULL,
  name         VARCHAR(100) NOT NULL,
  stage        ENUM('ACTIVE','DONE') NOT NULL,     -- INBOX nie występuje tu
  sort_order   INT NOT NULL DEFAULT 0,
  is_default_active TINYINT(1) NOT NULL DEFAULT 0, -- domyślny status po accept
  created_at   DATETIME(3) NOT NULL,
  updated_at   DATETIME(3) NOT NULL,
  version      BIGINT NOT NULL DEFAULT 0,
  KEY ix_status_project (project_id, sort_order),
  KEY ix_status_project_stage (project_id, stage),
  CONSTRAINT fk_status_project FOREIGN KEY (project_id) REFERENCES projects(id)
) ENGINE=InnoDB;

-- =========================
-- CUSTOM FIELDS (per projekt)
-- typed union wartości jest w task_field_values
-- =========================
CREATE TABLE project_fields (
  id           CHAR(26) PRIMARY KEY,
  project_id   CHAR(26) NOT NULL,
  name         VARCHAR(120) NOT NULL,
  field_type   ENUM('text','number','date','select','bool') NOT NULL,
  is_required  TINYINT(1) NOT NULL DEFAULT 0,      -- bazowe wymaganie (override niżej)
  -- default może być: static (wartość) albo dynamic (np today/tomorrow dla date)
  default_kind ENUM('none','static','dynamic') NOT NULL DEFAULT 'none',
  default_value_json JSON NULL,
  sort_order   INT NOT NULL DEFAULT 0,
  created_at   DATETIME(3) NOT NULL,
  updated_at   DATETIME(3) NOT NULL,
  version      BIGINT NOT NULL DEFAULT 0,
  KEY ix_field_project (project_id, sort_order),
  KEY ix_field_project_type (project_id, field_type),
  CONSTRAINT fk_field_project FOREIGN KEY (project_id) REFERENCES projects(id)
) ENGINE=InnoDB;

CREATE TABLE project_field_options (
  id         CHAR(26) PRIMARY KEY,
  field_id   CHAR(26) NOT NULL,
  label      VARCHAR(120) NOT NULL,
  color      VARCHAR(16) NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  version    BIGINT NOT NULL DEFAULT 0,
  KEY ix_opt_field (field_id, sort_order),
  CONSTRAINT fk_opt_field FOREIGN KEY (field_id) REFERENCES project_fields(id)
) ENGINE=InnoDB;

-- Override wymaganych pól per stage/status (dla ACTIVE/DONE; INBOX ma osobny flow accept)
CREATE TABLE project_field_requirements (
  id         BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  project_id CHAR(26) NOT NULL,
  field_id   CHAR(26) NOT NULL,
  stage      ENUM('ACTIVE','DONE') NOT NULL,
  status_id  CHAR(26) NULL,                        -- jeśli override per konkretny status
  is_required TINYINT(1) NOT NULL,
  created_at DATETIME(3) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  version    BIGINT NOT NULL DEFAULT 0,
  UNIQUE KEY uq_req (project_id, field_id, stage, status_id),
  KEY ix_req_project (project_id),
  CONSTRAINT fk_req_project FOREIGN KEY (project_id) REFERENCES projects(id),
  CONSTRAINT fk_req_field FOREIGN KEY (field_id) REFERENCES project_fields(id),
  CONSTRAINT fk_req_status FOREIGN KEY (status_id) REFERENCES project_statuses(id)
) ENGINE=InnoDB;

-- =========================
-- TASKS
-- stage core: INBOX|ACTIVE|DONE
-- INBOX: project_id NULL, status_id NULL
-- ACTIVE/DONE: project_id not null, status_id not null (spójność pilnuje backend)
-- deadline_date: DATE (kalendarzowa), interpretowana w tz usera jako "do końca dnia"
-- =========================
CREATE TABLE tasks (
  id            CHAR(26) PRIMARY KEY,
  workspace_id  CHAR(26) NOT NULL,
  project_id    CHAR(26) NULL,
  status_id     CHAR(26) NULL,
  stage         ENUM('INBOX','ACTIVE','DONE') NOT NULL,
  title         VARCHAR(500) NOT NULL,
  notes         MEDIUMTEXT NULL,

  created_by    CHAR(26) NOT NULL,
  assigned_to   CHAR(26) NULL,                     -- core, choć w MVP mało użyteczne
  created_at    DATETIME(3) NOT NULL,
  updated_at    DATETIME(3) NOT NULL,
  version       BIGINT NOT NULL DEFAULT 0,

  inbox_entered_at DATETIME(3) NULL,               -- ustawiane przy INBOX
  snoozed_until    DATETIME(3) NULL,               -- UTC timestamp
  done_at          DATETIME(3) NULL,               -- ustawiane przy wejściu w DONE

  deadline_date DATE NULL,                         -- yyyy-mm-dd
  deleted_at    DATETIME(3) NULL,
  deleted_by    CHAR(26) NULL,

  source_type   VARCHAR(50) NULL,                  -- pod przyszłe integracje
  external_id   VARCHAR(255) NULL,
  source_meta   JSON NULL,

  KEY ix_tasks_ws_stage (workspace_id, stage),
  KEY ix_tasks_project_status (project_id, status_id),
  KEY ix_tasks_project_stage (project_id, stage),
  KEY ix_tasks_deadline (deadline_date),
  KEY ix_tasks_inbox_sort (workspace_id, stage, snoozed_until, inbox_entered_at),
  KEY ix_tasks_updated (workspace_id, updated_at),
  KEY ix_tasks_deleted (workspace_id, deleted_at),
  KEY ix_tasks_external (workspace_id, source_type, external_id),
  CONSTRAINT fk_task_ws FOREIGN KEY (workspace_id) REFERENCES workspaces(id),
  CONSTRAINT fk_task_project FOREIGN KEY (project_id) REFERENCES projects(id),
  CONSTRAINT fk_task_status FOREIGN KEY (status_id) REFERENCES project_statuses(id),
  CONSTRAINT fk_task_created_by FOREIGN KEY (created_by) REFERENCES users(id),
  CONSTRAINT fk_task_assigned_to FOREIGN KEY (assigned_to) REFERENCES users(id),
  CONSTRAINT fk_task_deleted_by FOREIGN KEY (deleted_by) REFERENCES users(id)
) ENGINE=InnoDB;

-- Typed union wartości pól dla tasków
CREATE TABLE task_field_values (
  task_id     CHAR(26) NOT NULL,
  field_id    CHAR(26) NOT NULL,
  kind        ENUM('text','number','date','select','bool') NOT NULL,

  text_value   TEXT NULL,
  number_value DOUBLE NULL,
  date_value   DATE NULL,
  bool_value   TINYINT(1) NULL,
  option_id    CHAR(26) NULL,                      -- dla select

  updated_at  DATETIME(3) NOT NULL,
  version     BIGINT NOT NULL DEFAULT 0,

  PRIMARY KEY (task_id, field_id),
  KEY ix_tfv_field (field_id),
  KEY ix_tfv_select (option_id),
  CONSTRAINT fk_tfv_task FOREIGN KEY (task_id) REFERENCES tasks(id),
  CONSTRAINT fk_tfv_field FOREIGN KEY (field_id) REFERENCES project_fields(id),
  CONSTRAINT fk_tfv_option FOREIGN KEY (option_id) REFERENCES project_field_options(id)
) ENGINE=InnoDB;

-- Proposals z inboxa (pod rule-builder i accept dialog)
CREATE TABLE inbox_field_proposals (
  id          BIGINT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  task_id     CHAR(26) NOT NULL,
  field_id    CHAR(26) NOT NULL,
  kind        ENUM('text','number','date','select','bool') NOT NULL,

  text_value   TEXT NULL,
  number_value DOUBLE NULL,
  date_value   DATE NULL,
  bool_value   TINYINT(1) NULL,
  option_id    CHAR(26) NULL,

  source       VARCHAR(80) NOT NULL,               -- np. "parser", "user", "connector:X"
  confidence   DOUBLE NULL,
  extracted_at DATETIME(3) NOT NULL,

  KEY ix_prop_task (task_id),
  KEY ix_prop_task_field (task_id, field_id),
  CONSTRAINT fk_prop_task FOREIGN KEY (task_id) REFERENCES tasks(id),
  CONSTRAINT fk_prop_field FOREIGN KEY (field_id) REFERENCES project_fields(id),
  CONSTRAINT fk_prop_option FOREIGN KEY (option_id) REFERENCES project_field_options(id)
) ENGINE=InnoDB;

-- =========================
-- VIEWS (per user; scope workspace lub global)
-- settings_json trzyma: type, filters, sort, groupBy, hideDoneAfter, defaultSort, etc.
-- =========================
CREATE TABLE views (
  id            CHAR(26) PRIMARY KEY,
  owner_user_id CHAR(26) NOT NULL,
  scope_type    ENUM('WORKSPACE','GLOBAL') NOT NULL,
  workspace_id  CHAR(26) NULL,                      -- gdy WORKSPACE
  name          VARCHAR(200) NOT NULL,
  view_type     ENUM('INBOX','LIST','SCHEDULE','BOARD','TABLE') NOT NULL,
  settings_json JSON NOT NULL,

  created_at    DATETIME(3) NOT NULL,
  updated_at    DATETIME(3) NOT NULL,
  version       BIGINT NOT NULL DEFAULT 0,

  KEY ix_views_owner (owner_user_id),
  KEY ix_views_ws (workspace_id),
  KEY ix_views_owner_type (owner_user_id, view_type),
  CONSTRAINT fk_view_owner FOREIGN KEY (owner_user_id) REFERENCES users(id),
  CONSTRAINT fk_view_ws FOREIGN KEY (workspace_id) REFERENCES workspaces(id)
) ENGINE=InnoDB;

CREATE TABLE view_workspaces (
  view_id      CHAR(26) NOT NULL,
  workspace_id CHAR(26) NOT NULL,
  PRIMARY KEY (view_id, workspace_id),
  KEY ix_vw_ws (workspace_id),
  CONSTRAINT fk_vw_view FOREIGN KEY (view_id) REFERENCES views(id),
  CONSTRAINT fk_vw_ws FOREIGN KEY (workspace_id) REFERENCES workspaces(id)
) ENGINE=InnoDB;

-- Manual order: LexoRank per user+view+task
CREATE TABLE view_task_rank (
  view_id   CHAR(26) NOT NULL,
  user_id   CHAR(26) NOT NULL,
  task_id   CHAR(26) NOT NULL,
  rank      VARCHAR(64) NOT NULL,
  updated_at DATETIME(3) NOT NULL,
  version    BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (view_id, user_id, task_id),
  KEY ix_vtr_rank (view_id, user_id, rank),
  CONSTRAINT fk_vtr_view FOREIGN KEY (view_id) REFERENCES views(id),
  CONSTRAINT fk_vtr_user FOREIGN KEY (user_id) REFERENCES users(id),
  CONSTRAINT fk_vtr_task FOREIGN KEY (task_id) REFERENCES tasks(id)
) ENGINE=InnoDB;

-- =========================
-- INBOX RULES (per workspace)
-- conditions_json: AND-lista warunków (np. field proposals, source_type, title contains…)
-- action_json: accept/snooze/reject (MVP)
-- =========================
CREATE TABLE inbox_rules (
  id           CHAR(26) PRIMARY KEY,
  workspace_id CHAR(26) NOT NULL,
  name         VARCHAR(200) NOT NULL,
  is_enabled   TINYINT(1) NOT NULL DEFAULT 1,
  priority     INT NOT NULL DEFAULT 0,              -- kolejność reguł
  conditions_json JSON NOT NULL,
  action_json     JSON NOT NULL,

  created_at   DATETIME(3) NOT NULL,
  updated_at   DATETIME(3) NOT NULL,
  version      BIGINT NOT NULL DEFAULT 0,

  KEY ix_rules_ws (workspace_id, priority),
  CONSTRAINT fk_rules_ws FOREIGN KEY (workspace_id) REFERENCES workspaces(id)
) ENGINE=InnoDB;

ALTER TABLE tasks
  ADD COLUMN inbox_disposition ENUM('NONE','REJECTED') NOT NULL DEFAULT 'NONE' AFTER snoozed_until,
  ADD COLUMN rejected_at DATETIME(3) NULL AFTER inbox_disposition;

-- Indeks pod INBOX listy (aktywny inbox / rejected / snoozed)
CREATE INDEX ix_tasks_inbox_lists
  ON tasks (workspace_id, stage, inbox_disposition, snoozed_until, inbox_entered_at);
