-- Conteúdos do plano passam a ter tipo (aula, vídeo, quiz, exercício, leitura),
-- layout em blocos (aula), link do YouTube (vídeo) e várias questões (quiz/exercício).
ALTER TABLE contents ADD COLUMN type VARCHAR(20) NOT NULL DEFAULT 'LESSON'
    CHECK (type IN ('LESSON', 'VIDEO', 'QUIZ', 'EXERCISE', 'READING'));
ALTER TABLE contents ADD COLUMN video_url VARCHAR(1000);
-- JSON com os blocos da aula (título, texto, pontos importantes, dica, exemplo, vocabulário, divisor).
ALTER TABLE contents ADD COLUMN blocks TEXT;

CREATE TABLE content_question (
    id             UUID PRIMARY KEY,
    content_id     UUID        NOT NULL,
    statement      TEXT        NOT NULL,
    question_type  VARCHAR(20) NOT NULL CHECK (question_type IN ('MULTIPLE_CHOICE', 'TRUE_FALSE', 'SHORT_ANSWER')),
    correct_answer TEXT        NOT NULL,
    explanation    TEXT,
    points         INTEGER     NOT NULL DEFAULT 10 CHECK (points >= 0),
    order_index    INTEGER     NOT NULL DEFAULT 0,

    CONSTRAINT fk_content_question_content FOREIGN KEY (content_id) REFERENCES contents(id) ON DELETE CASCADE
);
CREATE INDEX idx_content_question_content ON content_question(content_id);

CREATE TABLE content_question_option (
    question_id  UUID    NOT NULL,
    option_order INTEGER NOT NULL,
    option_text  TEXT    NOT NULL,

    PRIMARY KEY (question_id, option_order),
    CONSTRAINT fk_content_question_option FOREIGN KEY (question_id) REFERENCES content_question(id) ON DELETE CASCADE
);
