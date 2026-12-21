import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { Logo } from '../../components/Logo';

export const AdminResetPassword: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [status, setStatus] = useState<'verifying' | 'valid' | 'invalid' | 'success'>('verifying');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const verifyToken = async () => {
      if (!token) {
        setErrorMsg('Nenhum token de redefinição foi encontrado no link.');
        setStatus('invalid');
        return;
      }

      try {
        const res = await fetch('/api/admin-password-reset', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ action: 'verify', token }),
        });

        const data = await res.json().catch(() => ({}));
        if (res.ok && data?.valid) {
          setMaskedEmail(data.maskedEmail || '');
          setStatus('valid');
        } else {
          setErrorMsg(data?.error || 'Link de redefinição inválido ou expirado.');
          setStatus('invalid');
        }
      } catch {
        setErrorMsg('Não foi possível validar o link de segurança neste momento.');
        setStatus('invalid');
      }
    };

    verifyToken();
  }, [token]);

  const rules = [
    { label: 'Mínimo de 8 caracteres', met: newPassword.length >= 8 },
    { label: 'Pelo menos 1 letra maiúscula', met: /[A-Z]/.test(newPassword) },
    { label: 'Pelo menos 1 letra minúscula', met: /[a-z]/.test(newPassword) },
    { label: 'Pelo menos 1 número', met: /[0-9]/.test(newPassword) },
    { label: 'Pelo menos 1 caractere especial (@, #, !, ...)', met: /[^A-Za-z0-9]/.test(newPassword) },
    { label: 'Confirmação idêntica', met: Boolean(newPassword) && newPassword === confirmPassword },
  ];

  const allRulesMet = rules.every((r) => r.met);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!allRulesMet) {
      setErrorMsg('Atenda a todos os requisitos de segurança antes de salvar.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/admin-password-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          action: 'confirm',
          token,
          newPassword,
          confirmPassword,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok) {
        setStatus('success');
      } else {
        setErrorMsg(data?.error || 'Não foi possível concluir a redefinição de senha.');
      }
    } catch {
      setErrorMsg('Falha de comunicação com o servidor de segurança.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#101616] text-[#F6F3EC] flex flex-col items-center justify-center p-6 selection:bg-[#D8CBB3] selection:text-[#101616]">
      <div className="absolute top-8 left-8">
        <Link
          to="/admin/login"
          className="flex items-center gap-2 text-[#F6F3EC]/70 hover:text-[#D8CBB3] transition-colors group"
        >
          <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          <span>Voltar ao login</span>
        </Link>
      </div>

      <div className="w-full max-w-md bg-[#151f1f] border border-[#D8CBB3]/25 rounded-2xl p-8 sm:p-10 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#D8CBB3]/60 to-transparent" />

        <div className="flex justify-center mb-8">
          <Logo className="scale-90" />
        </div>

        {status === 'verifying' && (
          <div className="py-10 text-center space-y-4">
            <KeyRound className="w-10 h-10 text-[#D8CBB3] mx-auto animate-pulse" />
            <h1 className="text-xl font-serif text-[#FFFDF8]">Validando Link de Segurança</h1>
            <p className="text-xs text-[#F6F3EC]/65">Verificando autenticidade e validade do token...</p>
          </div>
        )}

        {status === 'invalid' && (
          <div className="py-6 text-center space-y-5">
            <div className="w-14 h-14 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 mx-auto flex items-center justify-center">
              <ShieldAlert className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-2xl font-serif text-[#FFFDF8] mb-2">Link Inválido ou Expirado</h1>
              <p className="text-sm text-[#F6F3EC]/75 font-light leading-relaxed">{errorMsg}</p>
            </div>
            <Link
              to="/admin/login"
              className="inline-flex w-full items-center justify-center py-3.5 bg-[#D8CBB3] hover:bg-[#FFFDF8] text-[#101616] font-semibold rounded-xl text-xs uppercase tracking-wider transition-all"
            >
              Solicitar Novo Link no Login
            </Link>
          </div>
        )}

        {status === 'valid' && (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="text-center space-y-1.5 mb-2">
              <h1 className="text-2xl font-serif text-[#FFFDF8]">Definir Nova Senha</h1>
              {maskedEmail && (
                <p className="text-xs text-[#D8CBB3]">
                  Conta verificada: <strong>{maskedEmail}</strong>
                </p>
              )}
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-xs text-center">
                {errorMsg}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#F6F3EC]/75 uppercase tracking-wider mb-1.5">
                Nova Senha
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#F6F3EC]/40" />
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  placeholder="Crie uma senha forte"
                  className="w-full bg-[#101616] border border-white/10 rounded-xl py-3 pl-10 pr-11 text-sm text-[#F6F3EC] focus:outline-none focus:border-[#D8CBB3]/60"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#F6F3EC]/40 hover:text-[#D8CBB3]"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#F6F3EC]/75 uppercase tracking-wider mb-1.5">
                Confirmar Nova Senha
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#F6F3EC]/40" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  placeholder="Repita a nova senha"
                  className="w-full bg-[#101616] border border-white/10 rounded-xl py-3 pl-10 pr-11 text-sm text-[#F6F3EC] focus:outline-none focus:border-[#D8CBB3]/60"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#F6F3EC]/40 hover:text-[#D8CBB3]"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#101616] border border-white/10 space-y-1.5">
              {rules.map((r) => (
                <div
                  key={r.label}
                  className={`flex items-center gap-2 text-xs ${
                    r.met ? 'text-emerald-400' : 'text-[#F6F3EC]/50'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>{r.label}</span>
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !allRulesMet}
              className="w-full py-3.5 bg-[#D8CBB3] hover:bg-[#FFFDF8] text-[#101616] font-semibold rounded-xl text-xs uppercase tracking-wider transition-all shadow-lg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? 'Salvando senha...' : 'Confirmar Nova Senha'}
            </button>
          </form>
        )}

        {status === 'success' && (
          <div className="py-6 text-center space-y-5 animate-fadeIn">
            <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-2xl font-serif text-[#FFFDF8] mb-2">Senha Alterada com Sucesso</h1>
              <p className="text-sm text-[#F6F3EC]/75 font-light leading-relaxed">
                Sua nova senha foi salva de forma criptografada e o link anterior foi invalidado.
              </p>
            </div>
            <Link
              to="/admin/login"
              className="inline-flex w-full items-center justify-center py-3.5 bg-[#D8CBB3] hover:bg-[#FFFDF8] text-[#101616] font-semibold rounded-xl text-xs uppercase tracking-wider transition-all"
            >
              Entrar no Painel Administrativo
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};
