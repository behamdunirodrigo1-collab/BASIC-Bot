

CREATE DATABASE IF NOT EXISTS `basic_bot`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `basic_bot`;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ------------------------------------------------------------
-- Usuários autenticados no painel
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `discord_id` VARCHAR(32) NOT NULL,
  `username` VARCHAR(100) NOT NULL,
  `global_name` VARCHAR(100) NULL,
  `avatar` VARCHAR(64) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_discord` (`discord_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Servidores onde o bot está presente
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `guilds` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `guild_id` VARCHAR(32) NOT NULL,
  `name` VARCHAR(255) NOT NULL DEFAULT '',
  `icon` VARCHAR(64) NULL,
  `owner_id` VARCHAR(32) NULL,
  `member_count` INT NOT NULL DEFAULT 0,
  `bot_present` TINYINT(1) NOT NULL DEFAULT 1,
  `bot_joined_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  `plan` VARCHAR(20) NULL DEFAULT NULL,
  `activated_at` DATETIME NULL DEFAULT NULL,
  `activation_key_id` BIGINT UNSIGNED NULL DEFAULT NULL,
  `activated_by` VARCHAR(32) NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_guilds_guild` (`guild_id`),
  KEY `idx_guilds_present` (`bot_present`),
  KEY `idx_guilds_plan` (`plan`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Chaves de ativação permanentes (vendidas na GGMAX)
-- Cada chave ativa um único servidor para sempre (plano Bronze/Prata/Ouro)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `activation_keys` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(32) NOT NULL,
  `plan` VARCHAR(20) NOT NULL DEFAULT 'ouro',
  `status` ENUM('available','used','revoked') NOT NULL DEFAULT 'available',
  `batch` VARCHAR(80) NULL,
  `note` VARCHAR(255) NULL,
  `created_by` VARCHAR(32) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `used_at` DATETIME NULL,
  `used_by_guild` VARCHAR(32) NULL,
  `used_by_user` VARCHAR(32) NULL,
  `revoked_at` DATETIME NULL,
  `revoked_by` VARCHAR(32) NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_activation_keys_code` (`code`),
  KEY `idx_activation_keys_status` (`status`),
  KEY `idx_activation_keys_guild` (`used_by_guild`),
  KEY `idx_activation_keys_batch` (`batch`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Configurações gerais por servidor
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `guild_settings` (
  `guild_id` VARCHAR(32) NOT NULL,
  `accent_color` VARCHAR(7) NOT NULL DEFAULT '#5865F2',
  `language` VARCHAR(5) NOT NULL DEFAULT 'pt-BR',
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`guild_id`),
  CONSTRAINT `fk_settings_guild` FOREIGN KEY (`guild_id`)
    REFERENCES `guilds` (`guild_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Módulos por servidor (configuração em JSON)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `guild_modules` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `guild_id` VARCHAR(32) NOT NULL,
  `module` VARCHAR(50) NOT NULL,
  `enabled` TINYINT(1) NOT NULL DEFAULT 0,
  `config` JSON NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_guild_module` (`guild_id`, `module`),
  KEY `idx_modules_guild` (`guild_id`),
  CONSTRAINT `fk_modules_guild` FOREIGN KEY (`guild_id`)
    REFERENCES `guilds` (`guild_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Mensagens automáticas
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `auto_messages` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `guild_id` VARCHAR(32) NOT NULL,
  `channel_id` VARCHAR(32) NOT NULL,
  `content` TEXT NULL,
  `embed` JSON NULL,
  `enabled` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_automessages_guild` (`guild_id`),
  CONSTRAINT `fk_automessages_guild` FOREIGN KEY (`guild_id`)
    REFERENCES `guilds` (`guild_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `auto_message_state` (
  `guild_id` VARCHAR(32) NOT NULL,
  `last_sent_at` DATETIME NULL,
  `next_index` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`guild_id`),
  CONSTRAINT `fk_autostate_guild` FOREIGN KEY (`guild_id`)
    REFERENCES `guilds` (`guild_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Painéis de cargos
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `role_panels` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `guild_id` VARCHAR(32) NOT NULL,
  `channel_id` VARCHAR(32) NOT NULL,
  `message_id` VARCHAR(32) NULL,
  `title` VARCHAR(256) NOT NULL DEFAULT 'Cargos',
  `description` TEXT NULL,
  `mode` ENUM('buttons','select','reaction') NOT NULL DEFAULT 'buttons',
  `placeholder` VARCHAR(150) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_panels_guild` (`guild_id`),
  KEY `idx_panels_message` (`message_id`),
  CONSTRAINT `fk_panels_guild` FOREIGN KEY (`guild_id`)
    REFERENCES `guilds` (`guild_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `role_panel_options` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `panel_id` BIGINT UNSIGNED NOT NULL,
  `role_id` VARCHAR(32) NOT NULL,
  `label` VARCHAR(80) NOT NULL,
  `emoji` VARCHAR(100) NULL,
  `description` VARCHAR(100) NULL,
  `style` VARCHAR(20) NOT NULL DEFAULT 'secondary',
  `sort_order` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_panel_options_panel` (`panel_id`),
  CONSTRAINT `fk_panel_options_panel` FOREIGN KEY (`panel_id`)
    REFERENCES `role_panels` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Sugestões
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `suggestions` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `guild_id` VARCHAR(32) NOT NULL,
  `channel_id` VARCHAR(32) NOT NULL,
  `message_id` VARCHAR(32) NULL,
  `author_id` VARCHAR(32) NOT NULL,
  `content` TEXT NOT NULL,
  `status` ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `upvotes` INT NOT NULL DEFAULT 0,
  `downvotes` INT NOT NULL DEFAULT 0,
  `reviewed_by` VARCHAR(32) NULL,
  `review_note` TEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_suggestions_guild` (`guild_id`, `created_at`),
  CONSTRAINT `fk_suggestions_guild` FOREIGN KEY (`guild_id`)
    REFERENCES `guilds` (`guild_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `suggestion_votes` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `suggestion_id` BIGINT UNSIGNED NOT NULL,
  `user_id` VARCHAR(32) NOT NULL,
  `vote` ENUM('up','down') NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_suggestion_vote` (`suggestion_id`, `user_id`),
  CONSTRAINT `fk_votes_suggestion` FOREIGN KEY (`suggestion_id`)
    REFERENCES `suggestions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Enquetes
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `polls` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `guild_id` VARCHAR(32) NOT NULL,
  `channel_id` VARCHAR(32) NOT NULL,
  `message_id` VARCHAR(32) NULL,
  `author_id` VARCHAR(32) NOT NULL,
  `question` VARCHAR(300) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_polls_guild` (`guild_id`, `created_at`),
  CONSTRAINT `fk_polls_guild` FOREIGN KEY (`guild_id`)
    REFERENCES `guilds` (`guild_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `poll_options` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `poll_id` BIGINT UNSIGNED NOT NULL,
  `label` VARCHAR(100) NOT NULL,
  `emoji` VARCHAR(100) NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_poll_options_poll` (`poll_id`),
  CONSTRAINT `fk_poll_options_poll` FOREIGN KEY (`poll_id`)
    REFERENCES `polls` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `poll_votes` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `poll_id` BIGINT UNSIGNED NOT NULL,
  `option_id` BIGINT UNSIGNED NOT NULL,
  `user_id` VARCHAR(32) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_poll_vote` (`poll_id`, `user_id`),
  KEY `idx_poll_votes_option` (`option_id`),
  CONSTRAINT `fk_poll_votes_poll` FOREIGN KEY (`poll_id`)
    REFERENCES `polls` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_poll_votes_option` FOREIGN KEY (`option_id`)
    REFERENCES `poll_options` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Feedback
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `feedback` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `guild_id` VARCHAR(32) NOT NULL,
  `channel_id` VARCHAR(32) NOT NULL,
  `message_id` VARCHAR(32) NULL,
  `author_id` VARCHAR(32) NOT NULL,
  `content` TEXT NOT NULL,
  `status` ENUM('open','resolved') NOT NULL DEFAULT 'open',
  `resolved_by` VARCHAR(32) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_feedback_guild` (`guild_id`, `created_at`),
  CONSTRAINT `fk_feedback_guild` FOREIGN KEY (`guild_id`)
    REFERENCES `guilds` (`guild_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Histórico administrativo
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `admin_logs` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `guild_id` VARCHAR(32) NOT NULL,
  `user_id` VARCHAR(32) NOT NULL,
  `username` VARCHAR(100) NOT NULL DEFAULT '',
  `action` VARCHAR(150) NOT NULL,
  `details` TEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_logs_guild` (`guild_id`, `created_at`),
  CONSTRAINT `fk_logs_guild` FOREIGN KEY (`guild_id`)
    REFERENCES `guilds` (`guild_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Status global do bot
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `bot_status` (
  `id` TINYINT NOT NULL DEFAULT 1,
  `last_heartbeat` DATETIME NULL,
  `ping` INT NOT NULL DEFAULT 0,
  `uptime_seconds` BIGINT NOT NULL DEFAULT 0,
  `guild_count` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO `bot_status` (`id`) VALUES (1)
  ON DUPLICATE KEY UPDATE `id` = `id`;

SET FOREIGN_KEY_CHECKS = 1;
