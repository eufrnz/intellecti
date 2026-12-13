package com.br.intellecti.service;

import com.br.intellecti.config.springSecurity.TokenService;
import com.br.intellecti.dto.account.AccountUpdateDTO;
import com.br.intellecti.dto.account.PasswordChangeDTO;
import com.br.intellecti.exception.BadRequestException;
import com.br.intellecti.exception.ConflictException;
import com.br.intellecti.models.enums.Role;
import com.br.intellecti.models.users.Student;
import com.br.intellecti.models.users.User;
import com.br.intellecti.repository.StudentRepository;
import com.br.intellecti.repository.TeacherRepository;
import com.br.intellecti.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AccountServiceTest {

    private final UUID id = UUID.randomUUID();
    private UserRepository users;
    private StudentRepository students;
    private TokenService tokens;
    private final PasswordEncoder encoder = new BCryptPasswordEncoder(4);
    private AccountService service;
    private User user;
    private Student student;

    @BeforeEach
    void setUp() {
        users = mock(UserRepository.class);
        students = mock(StudentRepository.class);
        tokens = mock(TokenService.class);
        service = new AccountService(users, students, mock(TeacherRepository.class), encoder, tokens);
        user = new User();
        user.setUsername("ana");
        user.setEmail("ana@mail.com");
        user.setRole(Role.ROLE_STUDENT);
        user.setPassword(encoder.encode("Senha#123"));
        student = new Student();
        student.setUser(user);
        student.setFirstName("Ana");
        student.setLastName("Silva");
        when(users.findById(id)).thenReturn(Optional.of(user));
        when(students.findByUserUsername(any())).thenReturn(Optional.of(student));
        when(tokens.generateToken(user)).thenReturn("novo-token");
    }

    @Test
    void updatesProfileAndReturnsNewToken() {
        var result = service.update(id, new AccountUpdateDTO("ana.s", " Ana.Nova@Mail.com ", "Ana", "Souza"));

        assertThat(user.getUsername()).isEqualTo("ana.s");
        assertThat(user.getEmail()).isEqualTo("ana.nova@mail.com");
        assertThat(student.getLastName()).isEqualTo("Souza");
        assertThat(result.token()).isEqualTo("novo-token");
    }

    @Test
    void rejectsUsernameTakenByAnotherUser() {
        when(users.existsByUsernameIgnoreCase("bia")).thenReturn(true);
        assertThatThrownBy(() -> service.update(id, new AccountUpdateDTO("bia", "ana@mail.com", "Ana", "Silva")))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void studentMustKeepFirstAndLastName() {
        assertThatThrownBy(() -> service.update(id, new AccountUpdateDTO("ana", "ana@mail.com", " ", "Silva")))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void changesPasswordOnlyWithTheCurrentOne() {
        assertThatThrownBy(() -> service.changePassword(id, new PasswordChangeDTO("errada!!1", "Nova#Senha1")))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("atual");
        assertThatThrownBy(() -> service.changePassword(id, new PasswordChangeDTO("Senha#123", "fraca")))
                .isInstanceOf(BadRequestException.class);

        service.changePassword(id, new PasswordChangeDTO("Senha#123", "Nova#Senha1"));

        assertThat(encoder.matches("Nova#Senha1", user.getPassword())).isTrue();
        verify(users).save(user);
    }
}
