import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import AuthLayout from '../../components/AuthLayout';
import { ActionButton, Field, FormAlert, PasswordInput, TextInput } from '../../components/ui/Form';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const { forgotPassword, resetPassword, loading } = useAuthStore();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [step, setStep] = useState<'request' | 'verify'>('request');
  const [error, setError] = useState('');

  const requestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const { error: requestError } = await forgotPassword(phone);
      if (requestError) throw requestError;
      setStep('verify');
    } catch (err: any) {
      setError(err.message || 'Le code n’a pas pu être envoyé. Réessayez.');
    }
  };

  const submitNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }
    if (newPassword.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères.');
      return;
    }
    try {
      const { error: resetError } = await resetPassword(phone, code, newPassword);
      if (resetError) throw resetError;
      navigate('/login?reset=success');
    } catch (err: any) {
      setError(err.message || 'Le mot de passe n’a pas pu être modifié. Réessayez.');
    }
  };

  const restart = () => {
    setStep('request');
    setCode('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
  };

  const backToLogin = (
    <Link to="/login" className="font-semibold text-gray-900 underline-offset-4 hover:underline">
      Retour à la connexion
    </Link>
  );

  if (step === 'request') {
    return (
      <AuthLayout title="Mot de passe oublié" subtitle="Nous envoyons un code à 6 chiffres par SMS au numéro de votre compte (et par email si vous en avez un)." footer={backToLogin}>
        <form onSubmit={requestCode} className="space-y-5">
          {error && <FormAlert>{error}</FormAlert>}
          <Field label="Téléphone du compte">
            {(ids) => (
              <TextInput {...ids} type="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="77 123 45 67" required disabled={loading} />
            )}
          </Field>
          <ActionButton type="submit" loading={loading} loadingLabel="Envoi…">
            Recevoir le code
          </ActionButton>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Nouveau mot de passe" subtitle={`Saisissez le code reçu par SMS au ${phone}. Il est valable 10 minutes.`} footer={backToLogin}>
      <form onSubmit={submitNewPassword} className="space-y-5">
        {error && <FormAlert>{error}</FormAlert>}
        <Field label="Code de vérification">
          {(ids) => (
            <TextInput
              {...ids}
              inputMode="numeric"
              autoComplete="one-time-code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="123456"
              maxLength={6}
              required
              disabled={loading}
              className="text-center text-xl tracking-[0.5em]"
            />
          )}
        </Field>
        <Field label="Nouveau mot de passe" hint="8 caractères minimum, avec majuscule, minuscule, chiffre et caractère spécial.">
          {(ids) => <PasswordInput {...ids} autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required disabled={loading} />}
        </Field>
        <Field label="Confirmer le mot de passe">
          {(ids) => <PasswordInput {...ids} autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required disabled={loading} />}
        </Field>
        <ActionButton type="submit" loading={loading} loadingLabel="Enregistrement…" disabled={code.length !== 6}>
          Changer le mot de passe
        </ActionButton>
        <button type="button" onClick={restart} className="w-full text-sm font-medium text-gray-600 hover:text-gray-900">
          Je n’ai rien reçu : renvoyer un code
        </button>
        <p className="text-center text-xs text-gray-500">
          Toujours rien ? Contactez-nous au{' '}
          <a href="tel:+221787152818" className="font-medium text-gray-900 underline-offset-2 hover:underline">
            78 715 28 18
          </a>
          .
        </p>
      </form>
    </AuthLayout>
  );
}
