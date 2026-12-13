-- Conquistas desbloqueadas pelos alunos: uma linha por nível alcançado em cada família.
CREATE TABLE student_achievement (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id  UUID         NOT NULL REFERENCES student(id) ON DELETE CASCADE,
    code        VARCHAR(40)  NOT NULL,
    level       INTEGER      NOT NULL,
    unlocked_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    seen        BOOLEAN      NOT NULL DEFAULT FALSE,
    CONSTRAINT uk_student_achievement UNIQUE (student_id, code, level)
);
CREATE INDEX idx_student_achievement_unlocked ON student_achievement (unlocked_at DESC);

-- Nome de exibição do professor (opcional), editável na tela "Minha conta".
ALTER TABLE teacher ADD COLUMN first_name VARCHAR(255);
ALTER TABLE teacher ADD COLUMN last_name VARCHAR(255);
