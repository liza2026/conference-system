# Система подачи и приёма заявок на конференцию для девочек

Стек: Java 21, Spring Boot, PostgreSQL, Flyway, Spring Security (OAuth2 Authorization Server + Resource Server),
React 19, TypeScript, Vite, TanStack Query, React Hook Form, Zod, Font Awesome, Docker Compose.

## Суть

Участник подаёт, изменяет и отзывает заявку (название, направление, 1-2 автора, тезисы работы).
Тезисы: научная новизна и значимость, цель и задачи, описание методов и методик, результаты работы, обзор источников
(название работы вводится в заявке один раз). Все действия доступны только до времени Т1 (`DEADLINE_T1` в `.env`),
после него сервер отвечает `409`. Подающего заявку сервер берёт из токена, а не из тела запроса.

Статусы заявки: подана, изменена, отозвана (запись при отзыве не удаляется).

Роли: участник (есть у всех), организатор направления, член экспертной комиссии (хранятся в `direction_user_role`).
Сейчас реализован организатор: он только просматривает поданные, изменённые и отозванные заявки своих направлений
(раздел «Заявки направления»), может утверждать или отклонять заявку, либо отправляет ее на доработку. Проверка прав выполняется на сервере.

## Аутентификация и защита

- Вход `POST /api/auth/login`: сервер выдаёт JWT (RS256), подписанный ключом из JWK-набора сервера авторизации
  (публикуется на `/oauth2/jwks`, метаданные на `/.well-known/openid-configuration`).
- JWT лежит в cookie `access_token` с флагами `HttpOnly` и `SameSite=Lax` (при HTTPS добавьте `COOKIE_SECURE=true`):
  JavaScript токен не читает, поэтому XSS его не украдёт. Токен не хранится ни в `localStorage`, ни в `sessionStorage`.
- Защита от XSRF: cookie `XSRF-TOKEN` (читаемая) + заголовок `X-XSRF-TOKEN` во всех запросах, меняющих данные.
  Запрос без заголовка получает `403`.
- Роли читаются из БД при каждом запросе, поэтому выдача и снятие роли действует сразу.
- Ключ JWK создаётся при запуске бэкенда: после его перезапуска нужно войти заново.

Как назначить организатора (после регистрации пользователя):

```
docker compose exec db psql -U <DB_USER> -d <DB_NAME> -c "INSERT INTO direction_user_role (user_id, direction_id, role) SELECT id, 2, 'ORGANIZER' FROM app_user WHERE email = 'почта@пользователя'"
```

## Запуск

Нужен Docker Desktop.

```
copy .env.example .env
docker compose up -d --build
```

Сайт: http://localhost:8081. Остановить: `docker compose down`.

Таблицы изменены в третьей миграции (`V3__add_application_submitter.sql`), поэтому при обновлении со старой версии
база пересоздаётся: `docker compose down -v`.

Для разработки: `docker compose up -d db`, бэкенд запускается из IDE (порт 8080),
фронтенд командами `cd frontend`, `npm install`, `npm run dev` (порт 5173).

## Тесты

- Бэкенд: `cd backend`, `./mvnw test` (нужен запущенный Docker: тесты поднимают временную PostgreSQL).
  Модульные тесты (без БД): `ApplicationQueryTest`, `ApplicationEntityTest`, `JwtTokenServiceTest`,
  `CookieBearerTokenResolverTest`, `PersonNamesTest`. Интеграционные: сервисы и контроллеры (включая вход, cookie, XSRF, роли).
- Фронтенд, модульные: `cd frontend`, `npm install`, `npm test` (Vitest + Testing Library + MSW).
- Фронтенд, сквозные: запустите стек (`docker compose up -d --build`), затем `npx playwright install chromium`
  и `npm run test:e2e` (Playwright).
