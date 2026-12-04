-- Estrutura do banco relacional (MySQL 8).
-- O backend executa os CREATE TABLE deste arquivo ao subir e no comando npm run db:setup.
-- Para rodar manualmente: mysql -u root -p < backend/src/database/schema.sql

CREATE DATABASE IF NOT EXISTS casa_dos_games
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE casa_dos_games;

-- Contas que podem entrar no sistema. A senha fica apenas como hash scrypt.
CREATE TABLE IF NOT EXISTS users (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(80) NOT NULL,
  email VARCHAR(120) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Catálogo de jogos, entidade central do CRUD.
-- thumbnail guarda só a URL da imagem; vazio significa "sem imagem" e o frontend desenha a capa.
-- uq_games_title impede dois jogos com o mesmo título (a API responde 409).
-- idx_games_genre atende o filtro por gênero da listagem paginada.
CREATE TABLE IF NOT EXISTS games (
  id INT NOT NULL AUTO_INCREMENT,
  title VARCHAR(120) NOT NULL,
  thumbnail VARCHAR(2048) NOT NULL DEFAULT '',
  short_description VARCHAR(500) NOT NULL,
  genre VARCHAR(40) NOT NULL,
  platform VARCHAR(40) NOT NULL,
  game_url VARCHAR(500) NOT NULL DEFAULT '',
  PRIMARY KEY (id),
  UNIQUE KEY uq_games_title (title),
  KEY idx_games_genre (genre)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
