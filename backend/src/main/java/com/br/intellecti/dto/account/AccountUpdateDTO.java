package com.br.intellecti.dto.account;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AccountUpdateDTO(
        @NotBlank(message = "Informe o nome de usuário.")
        @Size(min = 3, max = 50, message = "O nome de usuário deve ter entre 3 e 50 caracteres.")
        String username,
        @NotBlank(message = "Informe o e-mail.")
        @Email(message = "E-mail inválido.")
        String email,
        @Size(max = 100, message = "O nome deve ter no máximo 100 caracteres.")
        String firstName,
        @Size(max = 100, message = "O sobrenome deve ter no máximo 100 caracteres.")
        String lastName
) {
}
