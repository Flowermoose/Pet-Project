-- Pet task app schema (MySQL 8.0.16+ required for CHECK constraints)

CREATE DATABASE IF NOT EXISTS pet_app
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE pet_app;

-- ---------------------------------------------------------
-- USERS (accounts that can log in)
-- ---------------------------------------------------------
CREATE TABLE users (
  id             BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email          VARCHAR(255)    NOT NULL,
  password_hash  VARCHAR(255)    NOT NULL,           -- store bcrypt/argon2 hash, never plain text
  display_name   VARCHAR(100)    NOT NULL,
  main_color     CHAR(7)         NOT NULL DEFAULT '#4F46E5',
  accent_color   CHAR(7)         NOT NULL DEFAULT '#F59E0B',
  theme_mode     ENUM('light','dark') NOT NULL DEFAULT 'light',
  created_at     TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  CONSTRAINT chk_users_main_color   CHECK (main_color   REGEXP '^#[0-9A-Fa-f]{6}$'),
  CONSTRAINT chk_users_accent_color CHECK (accent_color REGEXP '^#[0-9A-Fa-f]{6}$')
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- PETS (each belongs to one user, has its own color)
-- ---------------------------------------------------------
CREATE TABLE pets (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     BIGINT UNSIGNED NOT NULL,
  name        VARCHAR(100)    NOT NULL,
  species     VARCHAR(50)     NULL,
  breed       VARCHAR(100)    NULL,
  birthdate   DATE            NULL,
  color       CHAR(7)         NOT NULL DEFAULT '#10B981',
  notes       TEXT            NULL,
  created_at  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pets_id_user (id, user_id),          -- lets tasks verify pet/owner match
  KEY idx_pets_user (user_id),
  CONSTRAINT fk_pets_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT chk_pets_color CHECK (color REGEXP '^#[0-9A-Fa-f]{6}$')
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- TO-DO LISTS (own colors + theme mode)
-- ---------------------------------------------------------
CREATE TABLE todo_lists (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id       BIGINT UNSIGNED NOT NULL,
  title         VARCHAR(150)    NOT NULL,
  description   TEXT            NULL,
  main_color    CHAR(7)         NOT NULL DEFAULT '#4F46E5',
  accent_color  CHAR(7)         NOT NULL DEFAULT '#F59E0B',
  theme_mode    ENUM('light','dark') NOT NULL DEFAULT 'light',
  created_at    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_lists_id_user (id, user_id),         -- lets tasks verify list/owner match
  KEY idx_lists_user (user_id),
  CONSTRAINT fk_lists_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT chk_lists_main_color   CHECK (main_color   REGEXP '^#[0-9A-Fa-f]{6}$'),
  CONSTRAINT chk_lists_accent_color CHECK (accent_color REGEXP '^#[0-9A-Fa-f]{6}$')
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- TASKS (belong to a list, are for a pet, have a time + extra info)
-- user_id is repeated here so composite foreign keys guarantee the
-- list and the pet both belong to the same user.
-- ---------------------------------------------------------
CREATE TABLE tasks (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id       BIGINT UNSIGNED NOT NULL,
  list_id       BIGINT UNSIGNED NOT NULL,
  pet_id        BIGINT UNSIGNED NOT NULL,
  title         VARCHAR(150)    NOT NULL,
  additional_info TEXT          NULL,
  scheduled_at  DATETIME        NULL,                -- the time the task should happen
  is_completed  TINYINT(1)      NOT NULL DEFAULT 0,  -- checked off or not
  completed_at  DATETIME        NULL,
  sort_order    INT             NOT NULL DEFAULT 0,
  created_at    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_tasks_list (list_id, sort_order),
  KEY idx_tasks_pet (pet_id),
  KEY idx_tasks_schedule (user_id, scheduled_at),
  CONSTRAINT fk_tasks_list FOREIGN KEY (list_id, user_id)
    REFERENCES todo_lists (id, user_id) ON DELETE CASCADE,
  CONSTRAINT fk_tasks_pet FOREIGN KEY (pet_id, user_id)
    REFERENCES pets (id, user_id) ON DELETE CASCADE,
  CONSTRAINT chk_tasks_completed CHECK (is_completed IN (0,1))
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- CONVERSATIONS (one per list; between the list owner and a guest)
-- The guest has no account, so they get a name and a secret token
-- that goes in the link you share with them.
-- ---------------------------------------------------------
CREATE TABLE conversations (
  id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  list_id       BIGINT UNSIGNED NOT NULL,
  guest_name    VARCHAR(100)    NOT NULL,
  guest_token   CHAR(64)        NOT NULL,            -- random string, e.g. hex of 32 random bytes
  created_at    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_conversations_list (list_id),        -- one conversation per list
  UNIQUE KEY uq_conversations_token (guest_token),
  CONSTRAINT fk_conversations_list FOREIGN KEY (list_id)
    REFERENCES todo_lists (id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE messages (
  id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  conversation_id BIGINT UNSIGNED NOT NULL,
  sender_type     ENUM('user','guest') NOT NULL,
  sender_user_id  BIGINT UNSIGNED NULL,
  body            TEXT            NOT NULL,
  sent_at         TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  read_at         DATETIME        NULL,
  PRIMARY KEY (id),
  KEY idx_messages_conversation (conversation_id, sent_at),
  CONSTRAINT fk_messages_conversation FOREIGN KEY (conversation_id)
    REFERENCES conversations (id) ON DELETE CASCADE,
  CONSTRAINT fk_messages_user FOREIGN KEY (sender_user_id)
    REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT chk_messages_sender CHECK (
    (sender_type = 'user'  AND sender_user_id IS NOT NULL) OR
    (sender_type = 'guest' AND sender_user_id IS NULL)
  )
) ENGINE=InnoDB;


-- alter update

-- Run AFTER pet_app_schema.sql. Adds the fields the mobile design needs.
USE pet_app;
ALTER TABLE users
  ADD COLUMN first_name VARCHAR(60) NULL,
  ADD COLUMN last_name  VARCHAR(60) NULL,
  ADD COLUMN avatar_url VARCHAR(500) NULL,
  ADD COLUMN receive_messages TINYINT(1) NOT NULL DEFAULT 1,
  ADD COLUMN notifications    TINYINT(1) NOT NULL DEFAULT 1;
ALTER TABLE pets  ADD COLUMN photo_url VARCHAR(500) NULL;
ALTER TABLE tasks ADD COLUMN is_urgent TINYINT(1) NOT NULL DEFAULT 0;
CREATE TABLE pet_traits (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  pet_id BIGINT UNSIGNED NOT NULL,
  trait VARCHAR(200) NOT NULL,
  PRIMARY KEY (id),
  CONSTRAINT fk_traits_pet FOREIGN KEY (pet_id) REFERENCES pets (id) ON DELETE CASCADE
) ENGINE=InnoDB;