import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import { toast } from "sonner";
import { loginUser, type LoginRequest } from "../services/authService";
import { AUTH_ROLES, LOCAL_STORAGE_KEYS, normalizeRole } from "../constants/auth";

interface DecodedToken {
  role?: string;
  roles?: string[];
  sub?: string;
}

export function useLogin(navigateOverride?: (path: string) => void) {
  const routerNavigate = useNavigate();
  const navigate = navigateOverride ?? routerNavigate;
  const [formData, setFormData] = useState<LoginRequest>({
    username: "",
    password: "",
  });
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const data = await loginUser(formData);

      if (data.token) {
        localStorage.setItem(LOCAL_STORAGE_KEYS.TOKEN, data.token);
        localStorage.setItem(LOCAL_STORAGE_KEYS.USERNAME, data.username);
        localStorage.removeItem(LOCAL_STORAGE_KEYS.DISPLAY_NAME);

        const decoded: DecodedToken = jwtDecode(data.token);
        const userRole = normalizeRole(decoded.role || (decoded.roles && decoded.roles[0]) || "");
        if (userRole) {
          localStorage.setItem(LOCAL_STORAGE_KEYS.ROLE, userRole);
        }

        if (userRole === AUTH_ROLES.STUDENT) {
          navigate?.("/student/home");
        } else if (userRole === AUTH_ROLES.TEACHER) {
          navigate?.("/teacher/home");
        } else {
          toast.error("Usuário não possui uma role válida de acesso.");
          navigate?.("/");
        }
      } else {
        toast.error("Erro: Token não recebido do servidor.");
      }
    } catch (error: unknown) {
      console.error("Erro ao fazer login:", error);
      toast.error((error instanceof Error && error.message) || "Não foi possível conectar ao servidor.");
    } finally {
      setIsLoading(false);
    }
  };

  return {
    formData,
    isLoading,
    handleChange,
    handleSubmit,
  };
}