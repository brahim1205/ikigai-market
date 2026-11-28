import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import AuthLayout from '../../components/AuthLayout';
import { ActionButton, Field, FormAlert, PasswordInput, TextInput } from '../../components/ui/Form';

export default function LoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { signIn, loading } = useAuthStore();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({ identifier: '', password: '', general: '' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({ identifier: '', password: '', general: '' });

    // Un identifiant avec « @ » est un email, sinon un numéro de téléphone
    const isEmail = identifier.includes('@');

    try {
      const { error: signInError } = await signIn(isEmail ? '' : identifier, password, isEmail ? identifier : undefined);
      if (signInError) throw signInError;

      // Laisser le store se mettre à jour avant de lire le rôle
      setTimeout(() => {
        const user = useAuthStore.getState().user;
        if (user) {
          navigate(user.role === 'admin' ? '/admin' : user.role === 'client' ? '/' : '/unauthorized');
          return;
        }
        const storedAuth = localStorage.getItem('auth-storage');
        if (storedAuth) {
          try {
            const role = JSON.parse(storedAuth).state?.user?.role;
            if (role) {
              navigate(role === 'admin' ? '/admin' : '/');
              return;
            }
          } catch (parseError) {
            console.error('Error parsing auth storage:', parseError);
          }
        }
        navigate('/unauthorized');
      }, 100);
    } catch (err: any) {
      if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
        setErrors({
          identifier: err.fieldErrors.phone || err.fieldErrors.email || '',
          password: err.fieldErrors.password || '',
          general: '',
        });
      } else {
        setErrors({ identifier: '', password: '', general: err.message || 'Connexion impossible. Réessayez.' });
      }
    }
  };

  return (
    <AuthLayout
      title="Bon retour parmi nous"
      subtitle="Connectez-vous pour suivre vos commandes."
      footer={
        <>
          Pas encore de compte ?{' '}
          <Link to="/register" className="font-semibold text-gray-900 underline-offset-4 hover:underline">
            Créer un compte
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {params.get('reset') === 'success' && (
          <FormAlert tone="success">Mot de passe modifié. Vous pouvez vous connecter.</FormAlert>
        )}
        {errors.general && <FormAlert>{errors.general}</FormAlert>}

        <Field label="Téléphone ou email" error={errors.identifier}>
          {(ids) => (
            <TextInput
              {...ids}
              type="text"
              inputMode="email"
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="77 123 45 67"
              disabled={loading}
              required
            />
          )}
        </Field>

        <Field label="Mot de passe" error={errors.password}>
          {(ids) => (
            <PasswordInput
              {...ids}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              required
            />
          )}
        </Field>

        <div className="flex justify-end">
          <Link to="/reset-password" className="text-sm font-medium text-gray-600 hover:text-gray-900">
            Mot de passe oublié ?
          </Link>
        </div>

        <ActionButton type="submit" loading={loading} loadingLabel="Connexion…">
          Se connecter
        </ActionButton>
      </form>
    </AuthLayout>
  );
}
