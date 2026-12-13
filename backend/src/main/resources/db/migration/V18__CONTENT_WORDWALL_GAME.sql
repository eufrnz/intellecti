-- Novo tipo de conteúdo: jogo do Wordwall (código/link de incorporação salvo em external_url).
ALTER TABLE contents DROP CONSTRAINT IF EXISTS contents_type_check;
ALTER TABLE contents ADD CONSTRAINT contents_type_check
    CHECK (type IN ('LESSON', 'VIDEO', 'QUIZ', 'EXERCISE', 'READING', 'WORDWALL'));
ALTER TABLE contents ADD COLUMN external_url VARCHAR(1000);
