-- =============================================================================
-- Database thu 2 cho chatbot RAG: PostgreSQL + pgvector
-- Database 1 (MariaDB "stationery") van giu nghiep vu — KHONG doi.
-- =============================================================================
--
-- Cach 1 — psql (thay duong dan neu PostgreSQL khong o Program Files\PostgreSQL\17):
--
--   cd D:\BaiTapLon_WWWJava
--   & "D:\postgre\bin\psql.exe" -U postgres -d postgres -c "CREATE DATABASE stationery_vector;"
--   & "D:\postgre\bin\psql.exe" -U postgres -d stationery_vector -f database\pgvector-extensions.sql

--
-- Cach 2 — pgAdmin: tao database "stationery_vector", roi chay file
--   database/pgvector-extensions.sql tren database do.
--
-- Bang vector_store: Spring AI tu tao khi BE start
--   (app.chatbot.pgvector.initialize-schema=true).
-- =============================================================================

CREATE DATABASE stationery_vector;
