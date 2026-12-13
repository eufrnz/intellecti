package com.br.intellecti.models.enums;

/** Tipos de conteúdo de um dia do plano de estudo. */
public enum ContentType {
    /** Aula montada em blocos (título, texto, pontos importantes...). */
    LESSON,
    /** Vídeo do YouTube (o link fica salvo e o front exibe em iframe). */
    VIDEO,
    /** Quiz de múltipla escolha com quantas perguntas o professor quiser. */
    QUIZ,
    /** Exercício: enunciado + perguntas de resposta escrita. */
    EXERCISE,
    /** Leitura: PDF anexado pelo professor. */
    READING,
    /** Jogo do Wordwall (código de incorporação ou link). */
    WORDWALL;

    public boolean hasQuestions() {
        return this == QUIZ || this == EXERCISE;
    }
}
