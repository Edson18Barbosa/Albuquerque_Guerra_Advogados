import React, { useState } from 'react';
import { Logo } from '../../components/Logo';
import { Eye, EyeOff, Lock, Mail, ArrowLeft, X, CheckCircle2, KeyRound, ShieldCheck } from 'lucide-react';

export const AdminLogin: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Recovery modal states: ONLY email request -> email sent confirmation (no inline password reset!)
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoveryStep, setRecoveryStep] = useState<'email' | 'sent'>('email');
  const [isSendingReset, setIsSendingReset] = useState(false);
  const [recoveryMsg, setRecoveryMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoggingIn(true);

    try {
      const res = await fetch('/api/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password: password.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok && data?.session) {
        localStorage.setItem('albuquerque_guerra_admin_session', JSON.stringify(data.session));
        window.location.href = '/admin';
        return;
      }

      if (res.status === 404) {
        setError('Serviço de autenticação indisponível localmente. Utilize o acesso publicado na Netlify ou netlify dev.');
      } else {
        setError(data?.error || 'E-mail ou senha incorretos. Tente novamente ou use a opção Recuperar senha.');
      }
    } catch {
      setError('Falha de conexão ao validar credenciais. Tente novamente em instantes.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  // Step 1: Request signed reset link to be sent via email (anti-enumeration)
  const handleRequestResetEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecoveryMsg(null);

    const cleanEmail = recoveryEmail.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setRecoveryMsg({ type: 'error', text: 'Digite um endereço de e-mail válido.' });
      return;
    }

    setIsSendingReset(true);
    try {
      const res = await fetch('/api/admin-password-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          action: 'request',
          email: cleanEmail,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok) {
        setRecoveryMsg({
          type: 'success',
          text:
            data.message ||
            'Se o e-mail informado estiver cadastrado e ativo, enviamos um link seguro de redefinição válido por 15 minutos.',
        });
        setRecoveryStep('sent');
      } else if (res.status === 404) {
        setRecoveryMsg({
          type: 'error',
          text: 'O envio seguro de recuperação requer o servidor publicado na Netlify (ou netlify dev).',
        });
      } else {
        setRecoveryMsg({
          type: 'error',
          text: data?.error || 'Não foi possível processar sua solicitação no momento.',
        });
      }
    } catch {
      setRecoveryMsg({
        type: 'error',
        text: 'Erro de conexão ao solicitar recuperação por e-mail.',
      });
    } finally {
      setIsSendingReset(false);
    }
  };

  const handleCloseRecovery = () => {
    setShowRecoveryModal(false);
    setRecoveryStep('email');
    setRecoveryEmail('');
    setRecoveryMsg(null);
  };

  return (
    <div className="min-h-screen bg-[#101616] text-[#F6F3EC] flex flex-col items-center justify-center p-6 selection:bg-[#D8CBB3] selection:text-[#101616]">
      <div className="absolute top-8 left-8">
        <a href="/" className="flex items-center gap-2 text-[#F6F3EC]/70 hover:text-[#D8CBB3] transition-colors group">
          <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          <span>Voltar ao site</span>
        </a>
      </div>

      <div className="w-full max-w-md bg-[#151f1f] border border-[#D8CBB3]/20 rounded-2xl p-8 sm:p-12 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#D8CBB3]/50 to-transparent" />
        
        <div className="flex justify-center mb-10">
          <Logo className="scale-90" />
        </div>

        <h1 className="text-2xl font-serif text-center mb-8 text-[#FFFDF8]">Acesso Administrativo</h1>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-2">
            <label className="text-sm text-[#F6F3EC]/80 ml-1">E-mail</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#F6F3EC]/40" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                className="w-full bg-[#101616] border border-white/10 rounded-xl py-3 pl-12 pr-4 text-[#F6F3EC] focus:outline-none focus:border-[#D8CBB3]/50 transition-colors"
                placeholder="seu@email.com"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center ml-1">
              <label className="text-sm text-[#F6F3EC]/80">Senha</label>
              <button 
                type="button" 
                onClick={() => {
                  setRecoveryEmail('');
                  setRecoveryStep('email');
                  setRecoveryMsg(null);
                  setShowRecoveryModal(true);
                }}
                className="text-xs text-[#D8CBB3] hover:underline cursor-pointer font-medium"
              >
                Recuperar senha
              </button>
            </div>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#F6F3EC]/40" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="w-full bg-[#101616] border border-white/10 rounded-xl py-3 pl-12 pr-12 text-[#F6F3EC] focus:outline-none focus:border-[#D8CBB3]/50 transition-colors"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#F6F3EC]/40 hover:text-[#D8CBB3] transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 ml-1">
            <input
              type="checkbox"
              id="remember"
              defaultChecked
              className="w-4 h-4 rounded border-white/20 bg-[#101616] accent-[#D8CBB3]"
            />
            <label htmlFor="remember" className="text-sm text-[#F6F3EC]/80">
              Manter conectado
            </label>
          </div>

          <button
            type="submit"
            disabled={isLoggingIn}
            className="w-full py-3.5 bg-[#D8CBB3] hover:bg-[#FFFDF8] text-[#101616] font-semibold rounded-xl transition-colors shadow-lg mt-4 cursor-pointer text-sm uppercase tracking-wider disabled:opacity-50"
          >
            {isLoggingIn ? 'Autenticando...' : 'Entrar no painel'}
          </button>
        </form>
      </div>

      {/* Modal: Recuperação de Senha via E-mail Seguro */}
      {showRecoveryModal && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-[#151f1f] border border-[#D8CBB3]/30 rounded-2xl max-w-md w-full p-8 shadow-2xl relative">
            <button
              onClick={handleCloseRecovery}
              className="absolute top-6 right-6 p-1.5 hover:bg-white/10 rounded-full text-white/70 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-[#D8CBB3]/15 border border-[#D8CBB3]/30 flex items-center justify-center text-[#D8CBB3]">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-serif text-[#FFFDF8]">Recuperar Senha</h3>
                <p className="text-xs text-[#F6F3EC]/60">Validação segura por e-mail</p>
              </div>
            </div>

            {recoveryMsg && recoveryStep === 'email' && (
              <div className="mb-4 p-3 rounded-xl text-xs text-center border bg-red-500/10 border-red-500/30 text-red-400">
                {recoveryMsg.text}
              </div>
            )}

            {/* Step 1: Request Email Only (no password fields shown here!) */}
            {recoveryStep === 'email' && (
              <form onSubmit={handleRequestResetEmail} className="space-y-4">
                <p className="text-xs text-[#F6F3EC]/75 leading-relaxed text-justify">
                  Informe o seu e-mail administrativo cadastrado. Enviaremos um link exclusivo e criptografado (válido por 15 minutos) para que você redefina sua senha com segurança.
                </p>

                <div>
                  <label className="block text-xs font-semibold text-[#F6F3EC]/70 uppercase tracking-wider mb-1.5">
                    Seu E-mail Cadastrado
                  </label>
                  <input
                    type="email"
                    value={recoveryEmail}
                    onChange={(e) => setRecoveryEmail(e.target.value)}
                    required
                    placeholder="seu@email.com"
                    className="w-full bg-[#101616] border border-white/10 rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#D8CBB3]/50 text-[#F6F3EC]"
                  />
                </div>

                <div className="p-3 rounded-xl bg-[#101616] border border-white/5 flex items-start gap-2.5 text-[11px] text-[#F6F3EC]/60">
                  <ShieldCheck className="w-4 h-4 text-[#D8CBB3] shrink-0 mt-0.5" />
                  <span>Por proteção, a nova senha só pode ser definida pelo link enviado diretamente ao e-mail do titular.</span>
                </div>

                <div className="pt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleCloseRecovery}
                    className="px-4 py-2 hover:bg-white/5 rounded-xl text-xs cursor-pointer text-[#F6F3EC]/70 hover:text-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSendingReset}
                    className="px-6 py-2.5 bg-[#D8CBB3] text-[#101616] font-semibold rounded-xl text-xs hover:bg-[#FFFDF8] transition-all cursor-pointer disabled:opacity-50"
                  >
                    {isSendingReset ? 'Enviando...' : 'Enviar Link por E-mail'}
                  </button>
                </div>
              </form>
            )}

            {/* Step 2: Check Inbox Confirmation */}
            {recoveryStep === 'sent' && (
              <div className="text-center py-4 space-y-5 animate-fadeIn">
                <div className="w-16 h-16 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 mx-auto flex items-center justify-center shadow-lg">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <h4 className="text-xl font-serif text-[#FFFDF8]">Verifique sua Caixa de Entrada</h4>
                  <p className="text-xs text-[#F6F3EC]/75 leading-relaxed text-justify">
                    {recoveryMsg?.text}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCloseRecovery}
                  className="w-full py-3.5 bg-[#D8CBB3] hover:bg-[#FFFDF8] text-[#101616] font-semibold rounded-xl text-xs uppercase tracking-wider transition-all shadow-xl cursor-pointer"
                >
                  Entendido
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
