-- Добавляем поле подающего заявку
-- Пока nullable, чтобы сначала заполнить его для существующих заявок
ALTER TABLE application
    ADD COLUMN submitter_id BIGINT;

-- Для старых заявок подающим назначаем первого автора
UPDATE application a
SET submitter_id = au.user_id
    FROM author au
WHERE au.application_id = a.id
  AND au.position = 1;

-- После заполнения делаем поле обязательным
ALTER TABLE application
    ALTER COLUMN submitter_id SET NOT NULL;

-- Связываем подающего с зарегистрированным пользователем
ALTER TABLE application
    ADD CONSTRAINT fk_application_submitter
        FOREIGN KEY (submitter_id)
            REFERENCES app_user(id);

-- Индекс для поиска заявок по подающему
CREATE INDEX idx_application_submitter_id
    ON application(submitter_id);

-- Тезисы работы вместо загружаемого файла
ALTER TABLE application
DROP COLUMN thesis_file_name,
    DROP COLUMN thesis_file,
    ADD COLUMN novelty        TEXT NOT NULL DEFAULT '',
    ADD COLUMN goals          TEXT NOT NULL DEFAULT '',
    ADD COLUMN methods        TEXT NOT NULL DEFAULT '',
    ADD COLUMN results        TEXT NOT NULL DEFAULT '',
    ADD COLUMN sources_review TEXT NOT NULL DEFAULT '';

ALTER TABLE application
    ALTER COLUMN novelty        DROP DEFAULT,
ALTER COLUMN goals          DROP DEFAULT,
    ALTER COLUMN methods        DROP DEFAULT,
    ALTER COLUMN results        DROP DEFAULT,
    ALTER COLUMN sources_review DROP DEFAULT;

-- Новый статус «изменена» (организатор видит поданные, изменённые и отозванные заявки)
ALTER TABLE application DROP CONSTRAINT application_status_check;
ALTER TABLE application
    ADD CONSTRAINT application_status_check
        CHECK (status IN ('SUBMITTED', 'CHANGED', 'WITHDRAWN'));

-- Организатор выбирает заявки по своим направлениям
CREATE INDEX idx_application_direction_id ON application(direction_id);
