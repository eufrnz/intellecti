import { useEffect, useId, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Eye, EyeOff, KeyRound, LogOut, Save, UserRound, X } from 'lucide-react';
import { toast } from 'sonner';
import { changePassword, fetchAccount, updateAccount, type AccountDTO } from '../../services/accountService';
import { ApiError } from '../../services/http';
import { SkeletonBlock } from './Skeletons';
import { errorText, inputClass, primaryButtonClass } from './activityStyles';
import { clearSession, fullName, setSessionIdentity } from './session';
import { confirmAction } from './confirm';

const SPECIAL = /[^a-zA-Z0-9]/;

function Field({ label, hint, error, children, id }: { label: string; hint?: string; error?: string; children: ReactNode; id: string }) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-xs font-semibold text-[#374151]">{label}</label>
      {children}
      {error ? <p className="text-xs text-[#B00003]" role="alert">{error}</p> : hint ? <p className="text-xs text-[#9CA3AF]">{hint}</p> : null}
    </div>
  );
}

function PasswordInput({ id, value, onChange, autoComplete }: { id: string; value: string; onChange: (v: string) => void; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={id} type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)}
             autoComplete={autoComplete} className={`${inputClass} pr-10`} />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Ocultar senha' : 'Mostrar senha'} aria-pressed={show}
              className="absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg text-[#6B7280] hover:text-[#111827]">
        {show ? <EyeOff className="w-4 h-4" aria-hidden="true" /> : <Eye className="w-4 h-4" aria-hidden="true" />}
      </button>
    </div>
  );
}

function Rule({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <li className={`flex items-center gap-1.5 text-xs ${ok ? 'text-[#15803D]' : 'text-[#6B7280]'}`}>
      {ok ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <X className="w-3.5 h-3.5" aria-hidden="true" />}
      {children}
    </li>
  );
}

/** Minha conta: dados pessoais, usuário, e-mail, troca de senha e saída da conta. */
export function AccountPage({ role }: { role: 'teacher' | 'student' }) {
  const navigate = useNavigate();
  const uid = useId();
  const [account, setAccount] = useState<AccountDTO | null>(null);
  const [form, setForm] = useState({ firstName: '', lastName: '', username: '', email: '' });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [pwd, setPwd] = useState({ current: '', next: '', confirm: '' });
  const [changing, setChanging] = useState(false);

  useEffect(() => {
    fetchAccount()
      .then((a) => {
        setAccount(a);
        setForm({ firstName: a.firstName ?? '', lastName: a.lastName ?? '', username: a.username, email: a.email });
      })
      .catch((e) => toast.error(errorText(e, 'Não foi possível carregar sua conta.')));
  }, []);

  const dirty = !!account && (
    form.firstName.trim() !== (account.firstName ?? '') || form.lastName.trim() !== (account.lastName ?? '')
    || form.username.trim() !== account.username || form.email.trim().toLowerCase() !== account.email
  );
  const nameRequired = role === 'student';

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};
    if (nameRequired && !form.firstName.trim()) errors.firstName = 'Informe seu nome.';
    if (nameRequired && !form.lastName.trim()) errors.lastName = 'Informe seu sobrenome.';
    if (form.username.trim().length < 3) errors.username = 'Use pelo menos 3 caracteres.';
    else if (!/^[A-Za-z0-9._-]+$/.test(form.username.trim())) errors.username = 'Use apenas letras, números, ponto, hífen e sublinhado.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) errors.email = 'Informe um e-mail válido.';
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      const { account: updated, token } = await updateAccount({
        firstName: form.firstName.trim(), lastName: form.lastName.trim(), username: form.username.trim(), email: form.email.trim(),
      });
      setAccount(updated);
      setForm({ firstName: updated.firstName ?? '', lastName: updated.lastName ?? '', username: updated.username, email: updated.email });
      setSessionIdentity({ token, username: updated.username, displayName: fullName(updated.firstName, updated.lastName) || null });
      toast.success('Dados atualizados.');
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setFieldErrors(err.message.includes('e-mail') ? { email: err.message } : { username: err.message });
      } else if (err instanceof ApiError && err.fields) {
        setFieldErrors(err.fields);
      } else {
        toast.error(errorText(err));
      }
    } finally {
      setSaving(false);
    }
  };

  const rules = { length: pwd.next.length >= 8, special: SPECIAL.test(pwd.next), match: pwd.next.length > 0 && pwd.next === pwd.confirm };
  const canChange = pwd.current.length > 0 && rules.length && rules.special && rules.match && !changing;

  const submitPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!canChange) return;
    setChanging(true);
    try {
      await changePassword(pwd.current, pwd.next);
      setPwd({ current: '', next: '', confirm: '' });
      toast.success('Senha alterada. Use a nova senha no próximo login.');
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setChanging(false);
    }
  };

  const logout = async () => {
    const ok = await confirmAction({ title: 'Sair da conta?', description: 'Você precisará entrar de novo com usuário e senha.', confirmLabel: 'Sair', tone: 'warning' });
    if (!ok) return;
    clearSession();
    toast.success('Você saiu da sua conta.', { id: 'logout' });
    navigate('/login');
  };

  if (!account) {
    return (
      <div className="p-4 lg:p-6 max-w-3xl mx-auto space-y-4" aria-busy="true">
        <SkeletonBlock className="h-8 w-48" />
        <SkeletonBlock className="h-72" />
        <SkeletonBlock className="h-64" />
      </div>
    );
  }

  const memberSince = account.createdAt
    ? new Date(account.createdAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })
    : null;

  return (
    <div className="p-4 lg:p-6 max-w-3xl mx-auto space-y-5">
      <header>
        <h1 className="text-2xl font-bold text-[#111827]">Minha conta</h1>
        <p className="text-sm text-[#6B7280]">
          {role === 'teacher' ? 'Conta de professor(a)' : 'Conta de aluno(a)'}{memberSince ? ` · desde ${memberSince}` : ''}
        </p>
      </header>

      <form onSubmit={saveProfile} noValidate className="bg-white rounded-2xl p-5 border border-gray-100 space-y-4">
        <h2 className="text-base font-semibold text-[#111827] flex items-center gap-2">
          <UserRound className="w-4 h-4 text-[#081774]" aria-hidden="true" /> Dados pessoais
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field id={`${uid}-first`} label={nameRequired ? 'Nome' : 'Nome (opcional)'} error={fieldErrors.firstName}>
            <input id={`${uid}-first`} value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                   autoComplete="given-name" maxLength={100} className={inputClass} />
          </Field>
          <Field id={`${uid}-last`} label={nameRequired ? 'Sobrenome' : 'Sobrenome (opcional)'} error={fieldErrors.lastName}>
            <input id={`${uid}-last`} value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                   autoComplete="family-name" maxLength={100} className={inputClass} />
          </Field>
          <Field id={`${uid}-user`} label="Nome de usuário" hint="Usado para entrar na plataforma." error={fieldErrors.username}>
            <input id={`${uid}-user`} value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })}
                   autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={50} className={inputClass} />
          </Field>
          <Field id={`${uid}-email`} label="E-mail" error={fieldErrors.email}>
            <input id={`${uid}-email`} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                   autoComplete="email" className={inputClass} />
          </Field>
        </div>
        <div className="flex justify-end">
          <button type="submit" disabled={!dirty || saving} className={primaryButtonClass}>
            <Save className="w-4 h-4" aria-hidden="true" /> {saving ? 'Salvando...' : 'Salvar alterações'}
          </button>
        </div>
      </form>

      <form onSubmit={submitPassword} className="bg-white rounded-2xl p-5 border border-gray-100 space-y-4">
        <h2 className="text-base font-semibold text-[#111827] flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#081774]" aria-hidden="true" /> Trocar senha
        </h2>
        {/* Campo oculto de usuário: ajuda o gerenciador de senhas a associar a nova senha à conta certa. */}
        <input type="text" autoComplete="username" value={account.username} readOnly hidden />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field id={`${uid}-cur`} label="Senha atual">
            <PasswordInput id={`${uid}-cur`} value={pwd.current} onChange={(v) => setPwd({ ...pwd, current: v })} autoComplete="current-password" />
          </Field>
          <Field id={`${uid}-new`} label="Nova senha">
            <PasswordInput id={`${uid}-new`} value={pwd.next} onChange={(v) => setPwd({ ...pwd, next: v })} autoComplete="new-password" />
          </Field>
          <Field id={`${uid}-conf`} label="Confirmar nova senha">
            <PasswordInput id={`${uid}-conf`} value={pwd.confirm} onChange={(v) => setPwd({ ...pwd, confirm: v })} autoComplete="new-password" />
          </Field>
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1" aria-label="Requisitos da senha">
          <Rule ok={rules.length}>8 caracteres ou mais</Rule>
          <Rule ok={rules.special}>Um caractere especial (ex.: ! @ #)</Rule>
          <Rule ok={rules.match}>As duas senhas iguais</Rule>
        </ul>
        <div className="flex justify-end">
          <button type="submit" disabled={!canChange} className={primaryButtonClass}>
            <KeyRound className="w-4 h-4" aria-hidden="true" /> {changing ? 'Alterando...' : 'Alterar senha'}
          </button>
        </div>
      </form>

      <section className="bg-white rounded-2xl p-5 border border-gray-100 flex flex-col sm:flex-row sm:items-center gap-3 sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-[#111827]">Sessão</h2>
          <p className="text-xs text-[#6B7280]">Conectado como @{account.username}.</p>
        </div>
        <button type="button" onClick={logout}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-[#6B7280] hover:border-[#B00003] hover:text-[#B00003] hover:bg-[#FDECEC]">
          <LogOut className="w-4 h-4" aria-hidden="true" /> Sair da conta
        </button>
      </section>
    </div>
  );
}
