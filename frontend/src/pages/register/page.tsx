import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { useErrorToast, useSuccessToast } from '../../components/ui/Toast';
import AuthLayout from '../../components/AuthLayout';
import { ActionButton, Field, PasswordInput, TextInput } from '../../components/ui/Form';

const EMPTY_ERRORS = { fullName: '', phone: '', email: '', password: '', confirmPassword: '', acceptTerms: '' };

export default function RegisterPage() {
  const navigate = useNavigate();
  const { signUp, loading } = useAuthStore();
  const showErrorToast = useErrorToast();
  const showSuccessToast = useSuccessToast();
  const [form, setForm] = useState({ fullName: '', phone: '', email: '', password: '', confirmPassword: '', acceptTerms: false });
  const [errors, setErrors] = useState(EMPTY_ERRORS);

  const set = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors(EMPTY_ERRORS);

    if (form.password !== form.confirmPassword) {
      setErrors({ ...EMPTY_ERRORS, confirmPassword: 'Les deux mots de passe ne correspondent pas.' });
      return;
    }
    if (!form.acceptTerms) {
      setErrors({ ...EMPTY_ERRORS, acceptTerms: 'Merci d’accepter les conditions pour continuer.' });
      return;
    }

    try {
      const { error: signUpError } = await signUp(form.phone, form.password, form.fullName, form.email || undefined);
      if (signUpError) throw signUpError;

      showSuccessToast('Compte créé. Bienvenue !');
      const user = useAuthStore.getState().user;
      navigate(!user ? '/unauthorized' : user.role === 'admin' ? '/admin' : user.role === 'client' ? '/account' : '/unauthorized');
    } catch (err: any) {
      if (err.message?.includes('Utilisateur déjà existant') || err.code === 'AUTH_USER_ALREADY_EXISTS') {
        setErrors({ ...EMPTY_ERRORS, phone: 'Ce numéro a déjà un compte. Connectez-vous plutôt.' });
      } else if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
        setErrors({
          ...EMPTY_ERRORS,
          fullName: err.fieldErrors.full_name || '',
          phone: err.fieldErrors.phone || '',
          email: err.fieldErrors.email || '',
          password: err.fieldErrors.password || '',
        });
      } else {
        showErrorToast(err.message || 'Inscription impossible. Réessayez.');
      }
    }
  };

  return (
    <AuthLayout
      title="Créer un compte"
      subtitle="Pour commander et suivre vos livraisons."
      footer={
        <>
          Déjà inscrit ?{' '}
          <Link to="/login" className="font-semibold text-gray-900 underline-offset-4 hover:underline">
            Se connecter
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        <Field label="Nom complet" error={errors.fullName}>
          {(ids) => (
            <TextInput {...ids} name="fullName" autoComplete="name" value={form.fullName} onChange={set} placeholder="Modou Diop" disabled={loading} required />
          )}
        </Field>

        <Field label="Téléphone" error={errors.phone} hint="Il sert d’identifiant et pour la livraison.">
          {(ids) => (
            <TextInput {...ids} name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={set} placeholder="77 123 45 67" disabled={loading} required />
          )}
        </Field>

        <Field label="Email" optional error={errors.email}>
          {(ids) => (
            <TextInput {...ids} name="email" type="email" autoComplete="email" value={form.email} onChange={set} placeholder="vous@exemple.com" disabled={loading} />
          )}
        </Field>

        <Field label="Mot de passe" error={errors.password} hint="8 caractères minimum, avec majuscule, minuscule, chiffre et caractère spécial.">
          {(ids) => <PasswordInput {...ids} name="password" autoComplete="new-password" value={form.password} onChange={set} disabled={loading} required />}
        </Field>

        <Field label="Confirmer le mot de passe" error={errors.confirmPassword}>
          {(ids) => (
            <PasswordInput {...ids} name="confirmPassword" autoComplete="new-password" value={form.confirmPassword} onChange={set} disabled={loading} required />
          )}
        </Field>

        <div>
          <label className="flex cursor-pointer items-start gap-3 text-sm text-gray-600">
            <input
              type="checkbox"
              name="acceptTerms"
              checked={form.acceptTerms}
              onChange={set}
              disabled={loading}
              aria-invalid={errors.acceptTerms ? true : undefined}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-gray-300 accent-gray-900"
            />
            <span>
              J’accepte les{' '}
              <Link to="/conditions" target="_blank" className="font-medium text-gray-900 underline underline-offset-2">
                conditions générales et la politique de confidentialité
              </Link>{' '}
              d’IKIGAÏ Market.
            </span>
          </label>
          {errors.acceptTerms && <p className="mt-1.5 text-sm text-red-600">{errors.acceptTerms}</p>}
        </div>

        <ActionButton type="submit" loading={loading} loadingLabel="Création du compte…">
          Créer mon compte
        </ActionButton>
      </form>
    </AuthLayout>
  );
}
