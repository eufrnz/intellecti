import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Eye, EyeOff, BookOpen, GraduationCap, Mail, Lock, User, ChevronRight, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { useLogin } from '../../hooks/useLogin';
import { useRegisterStudent } from '../../hooks/useRegisterStudent';
import { useRegisterTeacher } from '../../hooks/useRegisterTeacher';
import type { NavigationProps } from '../../App';
import { BRAND_NAME, GRADIENTS, THEME_COLORS } from '../../constants/theme';
import { SESSION_EXPIRED_FLAG } from '../../services/http';

/** Marca oficial (logo navy e vermelho) — a mesma da barra lateral. */
function BrandMark({ size = 36, onDark = false }: { size?: number; onDark?: boolean }) {
  return (
    <span
      className="rounded-xl flex items-center justify-center flex-shrink-0"
      style={{ width: size + 8, height: size + 8, background: onDark ? '#FFFFFF' : 'transparent' }}
    >
      <img src="/logo.svg" alt="" style={{ width: size, height: size }} className="object-contain" />
    </span>
  );
}

interface AuthPagesProps extends NavigationProps {
  setUserRole: (role: 'teacher' | 'student') => void;
}

function LoginIllustration() {
  return (
    <svg aria-hidden="true" viewBox="0 0 480 400" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full max-w-md">
      <rect width="480" height="400" rx="24" fill="url(#bg-grad)" />
      <defs>
        <linearGradient id="bg-grad" x1="0" y1="0" x2="480" y2="400" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1E88E5" stopOpacity="0.15"/>
          <stop offset="1" stopColor="#42A5F5" stopOpacity="0.05"/>
        </linearGradient>
      </defs>
      {/* Floating cards */}
      <rect x="40" y="80" width="160" height="100" rx="16" fill="white" opacity="0.9" filter="url(#shadow)"/>
      <rect x="60" y="100" width="80" height="8" rx="4" fill="#1E88E5" opacity="0.3"/>
      <rect x="60" y="116" width="120" height="6" rx="3" fill="#6B7280" opacity="0.3"/>
      <rect x="60" y="130" width="100" height="6" rx="3" fill="#6B7280" opacity="0.2"/>
      <rect x="60" y="152" width="60" height="24" rx="12" fill="#1E88E5" opacity="0.8"/>
      {/* Book */}
      <rect x="280" y="60" width="160" height="120" rx="16" fill="white" opacity="0.9"/>
      <rect x="300" y="80" width="120" height="8" rx="4" fill="#FFC107" opacity="0.6"/>
      <rect x="300" y="96" width="100" height="6" rx="3" fill="#6B7280" opacity="0.3"/>
      <rect x="300" y="110" width="80" height="6" rx="3" fill="#6B7280" opacity="0.2"/>
      <rect x="300" y="124" width="110" height="6" rx="3" fill="#6B7280" opacity="0.2"/>
      <rect x="300" y="138" width="90" height="6" rx="3" fill="#6B7280" opacity="0.2"/>
      {/* Progress bar card */}
      <rect x="100" y="220" width="280" height="80" rx="16" fill="white" opacity="0.9"/>
      <rect x="120" y="240" width="80" height="6" rx="3" fill="#6B7280" opacity="0.3"/>
      <rect x="120" y="256" width="240" height="8" rx="4" fill="#E5E7EB"/>
      <rect x="120" y="256" width="180" height="8" rx="4" fill="#1E88E5"/>
      <rect x="120" y="276" width="60" height="6" rx="3" fill="#22C55E" opacity="0.6"/>
      {/* Stars */}
      <circle cx="60" cy="60" r="4" fill="#FFC107" opacity="0.6"/>
      <circle cx="420" cy="220" r="6" fill="#42A5F5" opacity="0.4"/>
      <circle cx="380" cy="320" r="4" fill="#FFC107" opacity="0.5"/>
      <circle cx="100" cy="340" r="5" fill="#1E88E5" opacity="0.3"/>
      {/* Large A letter */}
      <text x="200" y="200" fontSize="120" fontWeight="800" fill="#1E88E5" opacity="0.06" fontFamily="Inter">A</text>
      <defs>
        <filter id="shadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="4" stdDeviation="8" floodOpacity="0.1"/>
        </filter>
      </defs>
    </svg>
  );
}

export function AuthPages({ currentView, navigate, setUserRole }: AuthPagesProps) {
  const [registerStep, setRegisterStep] = useState<1 | 2>(1);
  const [selectedRole, setSelectedRole] = useState<'teacher' | 'student' | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');

  // Aviso após o redirecionamento por sessão expirada (401).
  useEffect(() => {
    if (sessionStorage.getItem(SESSION_EXPIRED_FLAG)) {
      sessionStorage.removeItem(SESSION_EXPIRED_FLAG);
      toast.warning('Sua sessão expirou. Entre novamente para continuar.', { id: 'session-expired' });
    }
  }, []);

  const navigateToRoute = (path: string) => {
    if (path === '/student/home') {
      navigate('student/dashboard');
      return;
    }

    if (path === '/teacher/home') {
      navigate('teacher/dashboard');
      return;
    }

    if (path === '/') {
      navigate('login');
      return;
    }

    navigate('login');
  };

  const {
    formData: loginFormData,
    isLoading: loginIsLoading,
    handleChange: handleLoginChange,
    handleSubmit: handleLoginSubmit,
  } = useLogin(navigateToRoute);

  const {
    formData: studentFormData,
    isLoading: studentIsLoading,
    handleChange: handleStudentChange,
    handleSubmit: handleStudentSubmit,
  } = useRegisterStudent(navigateToRoute);

  const {
    formData: teacherFormData,
    isLoading: teacherIsLoading,
    handleChange: handleTeacherChange,
    handleSubmit: handleTeacherSubmit,
  } = useRegisterTeacher(navigateToRoute);

  const handleRoleSelect = (role: 'teacher' | 'student') => {
    setSelectedRole(role);
    setRegisterStep(2);
    setUserRole(role);
  };

  const handleLogin = (e: React.FormEvent<HTMLFormElement>) => {
    if (!loginFormData.username || !loginFormData.password) {
      toast.error('Preencha usuário e senha.');
      return;
    }

    void handleLoginSubmit(e);
  };

  const handleRegister = (e: React.FormEvent<HTMLFormElement>) => {
    if (!selectedRole) {
      toast.error('Escolha primeiro se você é professor ou aluno.');
      return;
    }

    if (selectedRole === 'student') {
      const { firstName, lastName, username, email, password } = studentFormData;
      if (!firstName || !lastName || !username || !email || !password) {
        toast.error('Preencha todos os campos.');
        return;
      }

      if (password !== confirmPassword) {
        toast.error('As senhas não coincidem.');
        return;
      }

      void handleStudentSubmit(e);
      return;
    }

    const { username, email, password } = teacherFormData;
    if (!username || !email || !password) {
      toast.error('Preencha todos os campos.');
      return;
    }

    if (password !== confirmPassword) {
      toast.error('As senhas não coincidem.');
      return;
    }

    void handleTeacherSubmit(e);
  };

  const inputClass = 'w-full px-4 py-3 rounded-xl border border-[#D9D9D9] text-[#131336] placeholder:text-[#6C6C8C] focus:outline-none focus:border-[#1E88E5] focus:ring-2 focus:ring-[#1E88E5]/15 transition-[border-color,box-shadow]';

  if (currentView === 'login') {
    return (
      <div className="min-h-screen flex" style={{ backgroundColor: THEME_COLORS.surface }}>
        {/* Left illustration panel - desktop only */}
        <div className="hidden lg:flex lg:w-1/2 items-center justify-center p-12 relative overflow-hidden" style={{ background: GRADIENTS.brand }}>
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-10 left-10 w-32 h-32 rounded-full bg-white"/>
            <div className="absolute bottom-20 right-10 w-48 h-48 rounded-full bg-white"/>
            <div className="absolute top-1/2 left-1/3 w-20 h-20 rounded-full bg-white"/>
          </div>
          <div className="relative z-10 text-center">
            <div className="flex items-center justify-center gap-3 mb-8">
              <BrandMark size={32} onDark />
              <span className="text-white text-2xl" style={{fontWeight: 700}}>{BRAND_NAME}</span>
            </div>
            <LoginIllustration />
            <h2 className="text-white text-2xl mt-8 mb-3" style={{fontWeight: 700}}>Aprenda inglês um dia de cada vez</h2>
            <p className="text-white/70 text-base max-w-xs mx-auto">Planos de estudo diários, atividades e o acompanhamento do seu professor em um só lugar.</p>
          </div>
        </div>

        {/* Right form panel */}
        <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
            className="w-full max-w-md"
          >
            {/* Mobile logo */}
            <div className="flex items-center gap-3 mb-8 lg:hidden">
              <BrandMark size={32} />
              <span className="text-xl" style={{fontWeight: 700, color: THEME_COLORS.text}}>{BRAND_NAME}</span>
            </div>

            <div className="mb-8">
              <h1 className="text-3xl mb-2" style={{fontWeight: 700, color: THEME_COLORS.text}}>Bem-vindo de volta</h1>
              <p className="text-sm" style={{color: THEME_COLORS.muted}}>Entre para continuar seus estudos.</p>
            </div>

            <form onSubmit={handleLogin} className="space-y-4" noValidate>
              <div>
                <label htmlFor="login-username" className="block text-sm mb-1.5" style={{fontWeight: 500, color: '#374151'}}>Usuário</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4" style={{color: THEME_COLORS.muted}} />
                  <input
                    id="login-username"
                    type="text"
                    name="username"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="seu usuário"
                    value={loginFormData.username}
                    onChange={handleLoginChange}
                    className={inputClass + ' pl-10 bg-[#F8F6F6] focus:bg-white'}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className="block text-sm mb-1.5" style={{fontWeight: 500, color: '#374151'}}>Senha</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4" style={{color: THEME_COLORS.muted}} />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={loginFormData.password}
                    onChange={handleLoginChange}
                    className={inputClass + ' pl-10 pr-12 bg-[#F8F6F6] focus:bg-white'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-lg text-[#6C6C8C] hover:text-[#131336]"
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loginIsLoading}
                className="w-full py-3.5 rounded-xl text-white hover:opacity-90 mt-2 disabled:cursor-not-allowed disabled:opacity-70"
                style={{background: GRADIENTS.brand, fontWeight: 600, boxShadow: `0 12px 24px -8px ${THEME_COLORS.blue}55`}}
              >
                {loginIsLoading ? 'Entrando…' : 'Entrar'}
              </button>
            </form>

            <p className="text-center text-sm mt-6" style={{color: THEME_COLORS.muted}}>
              Ainda não tem conta?{' '}
              <button
                type="button"
                onClick={() => navigate('register')}
                className="hover:underline underline-offset-2"
                style={{fontWeight: 600, color: THEME_COLORS.blue}}
              >
                Criar conta
              </button>
            </p>
          </motion.div>
        </div>
      </div>
    );
  }

  // Register page
  return (
    <div className="min-h-screen flex items-center justify-center p-6" style={{ backgroundColor: THEME_COLORS.surface }}>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
        className="w-full max-w-2xl"
      >
        <div className="flex items-center gap-3 mb-8 justify-center">
          <BrandMark size={32} />
          <span className="text-xl" style={{fontWeight: 700, color: THEME_COLORS.text}}>{BRAND_NAME}</span>
        </div>

        {/* Steps indicator */}
        <div className="flex items-center justify-center gap-3 mb-8" aria-label={`Etapa ${registerStep} de 2`}>
          {[1, 2].map(step => (
            <div key={step} className="flex items-center gap-3">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-sm transition-colors"
                aria-current={registerStep === step ? 'step' : undefined}
                style={{
                  background: registerStep >= step ? THEME_COLORS.blue : '#E5E7EB',
                  color: registerStep >= step ? 'white' : '#6B7280',
                  fontWeight: 600
                }}
              >
                {step}
              </div>
              {step === 1 && <div className="w-16 h-0.5 rounded" style={{background: registerStep === 2 ? THEME_COLORS.blue : '#E5E7EB'}}/>}
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {registerStep === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              className="text-center"
            >
              <h1 className="text-3xl mb-2" style={{fontWeight: 700, color: THEME_COLORS.text}}>Crie sua conta no {BRAND_NAME}</h1>
              <p className="text-sm mb-8" style={{color: THEME_COLORS.muted}}>Primeiro, conte quem você é.</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg mx-auto">
                {[
                  {
                    role: 'teacher' as const,
                    icon: GraduationCap,
                    title: 'Sou professor',
                    desc: 'Monte planos de estudo, atribua aos alunos e acompanhe cada um.',
                    color: THEME_COLORS.blue,
                    bg: `${THEME_COLORS.blue}15`,
                    features: ['Planos de estudo por dia', 'Biblioteca de atividades', 'Correção com feedback', 'Progresso de cada aluno'],
                  },
                  {
                    role: 'student' as const,
                    icon: BookOpen,
                    title: 'Sou aluno',
                    desc: 'Estude o que seu professor preparou e acompanhe sua evolução.',
                    color: THEME_COLORS.blueDark,
                    bg: `${THEME_COLORS.blueDark}10`,
                    features: ['Plano de estudo do dia', 'Quizzes, vídeos e jogos', 'Sequência de dias e pontos', 'Notas e feedback'],
                  },
                ].map(({ role, icon: Icon, title, desc, color, bg, features }) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => handleRoleSelect(role)}
                    className="p-6 rounded-2xl border-2 text-left hover:border-[#081774] hover:shadow-lg group"
                    style={{
                      borderColor: selectedRole === role ? color : '#E5E7EB',
                      background: selectedRole === role ? bg : 'white',
                    }}
                  >
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4" style={{background: color + '20'}}>
                      <Icon className="w-6 h-6" style={{color}} aria-hidden="true" />
                    </div>
                    <h3 className="text-lg mb-1" style={{fontWeight: 700, color: '#111827'}}>{title}</h3>
                    <p className="text-sm text-[#6B7280] mb-4">{desc}</p>
                    <ul className="space-y-1.5">
                      {features.map(f => (
                        <li key={f} className="flex items-center gap-2 text-sm" style={{color: '#374151'}}>
                          <div className="w-1.5 h-1.5 rounded-full" style={{background: color}}/>
                          {f}
                        </li>
                      ))}
                    </ul>
                    <div className="flex items-center gap-1.5 mt-4" style={{color, fontWeight: 600}}>
                      <span className="text-sm">Continuar</span>
                      <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true"/>
                    </div>
                  </button>
                ))}
              </div>

              <p className="text-center text-[#6B7280] text-sm mt-6">
                Já tem conta?{' '}
                <button type="button" onClick={() => navigate('login')} className="hover:underline underline-offset-2" style={{fontWeight: 600, color: THEME_COLORS.blue}}>Entrar</button>
              </p>
            </motion.div>
          )}

          {registerStep === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              className="max-w-md mx-auto"
            >
              <button
                type="button"
                onClick={() => setRegisterStep(1)}
                className="flex items-center gap-2 text-[#6C6C8C] hover:text-[#131336] mb-6 text-sm py-2"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true"/>
                Voltar para a escolha de perfil
              </button>

              <div className="flex items-center gap-3 mb-6">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{background: selectedRole === 'teacher' ? THEME_COLORS.blue : THEME_COLORS.blueDark}}
                >
                  {selectedRole === 'teacher'
                    ? <GraduationCap className="w-5 h-5 text-white"/>
                    : <BookOpen className="w-5 h-5 text-white"/>
                  }
                </div>
                <div>
                  <h1 className="text-xl" style={{fontWeight: 700, color: '#111827'}}>Seus dados de acesso</h1>
                  <p className="text-sm text-[#6C6C8C]">Cadastro como {selectedRole === 'teacher' ? 'professor' : 'aluno'}</p>
                </div>
              </div>

              <form onSubmit={handleRegister} className="space-y-4" noValidate>
                {selectedRole === 'student' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="reg-first" className="block text-sm mb-1.5" style={{fontWeight: 500, color: '#374151'}}>Nome</label>
                      <input
                        type="text"
                        id="reg-first"
                        name="firstName"
                        autoComplete="given-name"
                        placeholder="Ana"
                        value={studentFormData.firstName}
                        onChange={handleStudentChange}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="reg-last" className="block text-sm mb-1.5" style={{fontWeight: 500, color: '#374151'}}>Sobrenome</label>
                      <input
                        type="text"
                        id="reg-last"
                        name="lastName"
                        autoComplete="family-name"
                        placeholder="Souza"
                        value={studentFormData.lastName}
                        onChange={handleStudentChange}
                        className={inputClass}
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="reg-email" className="block text-sm mb-1.5" style={{fontWeight: 500, color: '#374151'}}>E-mail</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]"/>
                    <input
                      id="reg-email"
                      type="email"
                      name="email"
                      autoComplete="email"
                      placeholder="voce@exemplo.com"
                      value={selectedRole === 'student' ? studentFormData.email : teacherFormData.email}
                      onChange={selectedRole === 'student' ? handleStudentChange : handleTeacherChange}
                      className={inputClass + ' pl-10'}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-username" className="block text-sm mb-1.5" style={{fontWeight: 500, color: '#374151'}}>Usuário</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]"/>
                    <input
                      type="text"
                      id="reg-username"
                      name="username"
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="anasouza"
                      value={selectedRole === 'student' ? studentFormData.username : teacherFormData.username}
                      onChange={selectedRole === 'student' ? handleStudentChange : handleTeacherChange}
                      className={inputClass + ' pl-10'}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-password" className="block text-sm mb-1.5" style={{fontWeight: 500, color: '#374151'}}>Senha</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]"/>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="reg-password"
                      name="password"
                      autoComplete="new-password"
                      aria-describedby="reg-password-hint"
                      placeholder="Mínimo de 8 caracteres"
                      value={selectedRole === 'student' ? studentFormData.password : teacherFormData.password}
                      onChange={selectedRole === 'student' ? handleStudentChange : handleTeacherChange}
                      className={inputClass + ' pl-10 pr-12'}
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-lg text-[#6C6C8C] hover:text-[#131336]" aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'} aria-pressed={showPassword}>
                      {showPassword ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                    </button>
                  </div>
                  <p id="reg-password-hint" className="text-xs mt-1.5" style={{color: THEME_COLORS.muted}}>Use ao menos 8 caracteres, incluindo um caractere especial (ex.: @, #, !).</p>
                </div>

                <div>
                  <label htmlFor="reg-confirm" className="block text-sm mb-1.5" style={{fontWeight: 500, color: '#374151'}}>Confirme a senha</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]"/>
                    <input id="reg-confirm" autoComplete="new-password" type={showConfirm ? 'text' : 'password'} placeholder="Repita a senha" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} className={inputClass + ' pl-10 pr-12'}/>
                    <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-lg text-[#6C6C8C] hover:text-[#131336]" aria-label={showConfirm ? 'Ocultar senha' : 'Mostrar senha'} aria-pressed={showConfirm}>
                      {showConfirm ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={selectedRole === 'student' ? studentIsLoading : teacherIsLoading}
                  className="w-full py-3.5 rounded-xl text-white hover:opacity-90 mt-2 disabled:cursor-not-allowed disabled:opacity-70"
                  style={{background: GRADIENTS.brand, fontWeight: 600, boxShadow: `0 12px 24px -8px ${THEME_COLORS.blue}55`}}
                >
                  {(selectedRole === 'student' ? studentIsLoading : teacherIsLoading) ? 'Criando conta…' : 'Criar conta'}
                </button>

              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
