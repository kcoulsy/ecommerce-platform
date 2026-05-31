# Agent Instructions

## Database Migrations

- Always use the `db:generate` script to create database migrations.
- Never create or edit migration SQL files manually.
- Never run migrations (for example `db:migrate`, `drizzle-kit migrate`, or direct SQL application) unless the user explicitly asks in the current chat.
