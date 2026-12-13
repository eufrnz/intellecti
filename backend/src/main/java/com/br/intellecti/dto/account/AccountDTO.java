package com.br.intellecti.dto.account;

import java.time.LocalDateTime;

/** Dados da conta do usuário logado (aluno ou professor). */
public record AccountDTO(
        String username,
        String email,
        String role,
        String firstName,
        String lastName,
        LocalDateTime createdAt
) {
}
