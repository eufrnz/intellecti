package com.br.intellecti.controller;

import com.br.intellecti.config.springSecurity.JWTUserData;
import com.br.intellecti.dto.account.AccountDTO;
import com.br.intellecti.dto.account.AccountUpdateDTO;
import com.br.intellecti.dto.account.AccountUpdateResponseDTO;
import com.br.intellecti.dto.account.PasswordChangeDTO;
import com.br.intellecti.service.AccountService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/account")
@Tag(name = "Minha conta")
public class AccountController {

    private final AccountService service;

    public AccountController(AccountService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Dados da conta do usuário logado")
    public AccountDTO get(@AuthenticationPrincipal JWTUserData user) {
        return service.get(user.userId());
    }

    @PutMapping
    @Operation(summary = "Atualiza nome, usuário e e-mail; devolve um token novo")
    public AccountUpdateResponseDTO update(@Valid @RequestBody AccountUpdateDTO dto,
                                           @AuthenticationPrincipal JWTUserData user) {
        return service.update(user.userId(), dto);
    }

    @PutMapping("/password")
    @Operation(summary = "Troca a senha (exige a senha atual)")
    public ResponseEntity<Void> changePassword(@Valid @RequestBody PasswordChangeDTO dto,
                                               @AuthenticationPrincipal JWTUserData user) {
        service.changePassword(user.userId(), dto);
        return ResponseEntity.noContent().build();
    }
}
