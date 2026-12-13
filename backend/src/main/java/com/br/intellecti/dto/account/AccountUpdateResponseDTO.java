package com.br.intellecti.dto.account;

/** Conta atualizada e um token novo (o token carrega o nome de usuário, que pode ter mudado). */
public record AccountUpdateResponseDTO(AccountDTO account, String token) {
}
