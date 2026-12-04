-- Решения организатора: на доработке, утверждена, отклонена
ALTER TABLE application DROP CONSTRAINT application_status_check;
ALTER TABLE application
    ADD CONSTRAINT application_status_check
        CHECK (status IN ('SUBMITTED', 'CHANGED', 'REVISION', 'APPROVED', 'REJECTED', 'WITHDRAWN'));

-- Комментарий организатора к последнему решению
ALTER TABLE application ADD COLUMN organizer_comment TEXT;