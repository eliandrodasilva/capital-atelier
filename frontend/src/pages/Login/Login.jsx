import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Mail, Lock, Eye, EyeOff } from 'lucide-react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import AuthService from '@/services/AuthService';
import AlertMessage from '@/components/ui/AlertMessage';
import { ThemeToggle } from '@/components/ThemeToggle';
import { BrandLogo } from '@/components/BrandLogo';
import {
  clearSessionExpiredFlag,
  getValidToken,
  hasSessionExpiredFlag,
} from '@/lib/auth';

const authService = new AuthService();

const LoginPage = () => {
  const navigate = useNavigate();

  const [credentials, setCredentials] = useState({
    email: '',
    password: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(() =>
    hasSessionExpiredFlag() ? 'Sua sessão expirou. Faça login novamente.' : ''
  );
  const [loading, setLoading] = useState(false);

  const token = getValidToken();

  useEffect(() => {
    clearSessionExpiredFlag();
  }, []);

  if (token) {
    return <Navigate to="/" replace />;
  }

  const handleChange = (e) => {
    setCredentials({
      ...credentials,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setLoading(true);

    try {
      const response = await authService.login(credentials);

      const token = response.data?.accessToken || response.data?.token;
      if (token) {
        localStorage.setItem('app-token', token);
        localStorage.setItem('usuario', JSON.stringify(response.data));
      }

      navigate('/');
    } catch (err) {
      setError(err?.response?.data?.message || 'E-mail ou senha inválidos.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-background text-foreground relative flex min-h-dvh w-full items-center justify-center px-4 py-16 font-sans sm:p-6">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="border-border bg-card text-card-foreground grid w-full max-w-[1000px] grid-cols-1 overflow-hidden rounded-none border md:grid-cols-2">
        <div className="flex flex-col justify-center p-6 sm:p-8 md:p-12">
          <div className="mb-6 flex items-center gap-2">
            <BrandLogo />
            <span className="text-lg font-semibold tracking-tight">
              Capital Atelier
            </span>
          </div>

          <div className="mb-6">
            <h1 className="text-2xl font-medium tracking-tight">
              Entrar na sua conta
            </h1>
          </div>

          <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-2">
              <Label htmlFor="email" className="text-muted-foreground">
                E-mail
              </Label>

              <div className="relative">
                <Mail className="text-muted-foreground absolute top-2.5 left-3 size-4" />

                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={credentials.email}
                  onChange={handleChange}
                  placeholder="seu@email.com"
                  className="pl-10"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="password" className="text-muted-foreground">
                  Senha
                </Label>
                <Link
                  to="/forgot-password"
                  className="text-muted-foreground hover:text-foreground text-sm"
                >
                  Esqueci minha senha
                </Link>
              </div>

              <div className="relative">
                <Lock className="text-muted-foreground absolute top-2.5 left-3 size-4" />

                <Input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={credentials.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="pr-10 pl-10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  className="text-muted-foreground hover:text-foreground absolute top-2.5 right-3 cursor-pointer"
                >
                  {showPassword ? (
                    <Eye className="size-4" />
                  ) : (
                    <EyeOff className="size-4" />
                  )}
                </button>
              </div>
            </div>

            <AlertMessage message={error} variant="error" />

            <Button
              type="submit"
              disabled={loading}
              className="w-full cursor-pointer font-semibold tracking-tight"
            >
              {loading ? 'Entrando...' : 'Entrar'}
            </Button>
          </form>

          <p className="border-border text-muted-foreground mt-6 border-t pt-5 text-center text-sm md:hidden">
            Ainda não tem conta?{' '}
            <Link
              to="/register"
              className="text-foreground font-medium underline underline-offset-4"
            >
              Cadastre-se
            </Link>
          </p>
        </div>

        <div className="border-border bg-secondary hidden flex-col items-center justify-center border-l p-12 text-center md:flex">
          <div className="relative z-10 flex flex-col items-center">
            <h2 className="mb-4 text-2xl font-semibold tracking-tight">
              Ainda não conhece o<br />
              Capital Atelier?
            </h2>

            <p className="text-muted-foreground max-w-[280px] text-sm leading-relaxed">
              O Capital Atelier é um projeto de controle de gastos pessoais,
              desenvolvido para a disciplina de Programação Web.
            </p>

            <Button variant="outline" asChild className="mt-6 px-8">
              <Link to="/register">Cadastre-se</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
