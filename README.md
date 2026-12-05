# TimeCapsule Opener

AWS Lambda-функция для автоматического открытия капсул TimeCapsule.

EventBridge Scheduler запускает функцию каждую минуту.

Функция:
- подключается к PostgreSQL;
- открывает капсулы, время которых наступило;
- создаёт уведомления в таблице `notifications`;
- возвращает количество открытых капсул.

После успешного выполнения результат передаётся в SNS через Lambda On-success destination.

Для подключения к базе используются переменные окружения `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` и `PGSSLMODE`.
