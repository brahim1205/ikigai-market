import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import logo from '../../assets/images/logo.png';

export default function ResetPasswordPage() {
  const { forgotPassword, resetPassword, loading } = useAuthStore();
  const [phone, setPhone] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [step, setStep] = useState<'request' | 'verify'>('request');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleRequestCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      const { error: requestError } = await forgotPassword(phone);

      if (requestError) throw requestError;

      setStep('verify');
      setIsSubmitted(true);
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'envoi du code');
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPassword !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }

    if (newPassword.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères');
      return;
    }

    try {
      const { error: resetError } = await resetPassword(phone, verificationCode, newPassword);

      if (resetError) throw resetError;

      // Redirect to login with success message
      window.location.href = '/login?reset=success';
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la réinitialisation du mot de passe');
    }
  };

  const handleResend = async () => {
    setStep('request');
    setIsSubmitted(false);
    setVerificationCode('');
    setNewPassword('');
    setConfirmPassword('');
    setError('');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-orange-50 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Logo Section */}
        <div className="text-center mb-10">
          <Link to="/" className="inline-block">
            <img
              src={logo}
              alt="IKIGAÏ Market"
              className="h-24 w-auto mx-auto mb-4 hover:scale-105 transition-transform duration-300"
            />
          </Link>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            {step === 'request' ? 'Mot de passe oublié ?' : 'Vérification'}
          </h1>
          <p className="text-gray-600">
            {step === 'request' 
              ? 'Pas de souci, nous allons vous aider' 
              : 'Entrez le code envoyé à votre téléphone'}
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          {!isSubmitted || step === 'verify' ? (
            <>
              {step === 'request' ? (
                <form onSubmit={handleRequestCode} className="space-y-6">
                  {error && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-sm text-red-600">{error}</p>
                    </div>
                  )}

                  {/* Phone */}
                  <div>
                    <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-2">
                      Numéro de téléphone
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <i className="ri-phone-line text-gray-400"></i>
                      </div>
                      <input
                        type="tel"
                        id="phone"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent transition-all"
                        placeholder="+221 XX XXX XX XX"
                        required
                        disabled={loading}
                      />
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-[#FE7C04] text-white py-3 rounded-lg font-semibold hover:bg-[#E56F03] transition-colors shadow-lg hover:shadow-xl whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <span className="flex items-center justify-center gap-2">
                        <i className="ri-loader-4-line animate-spin"></i>
                        Envoi...
                      </span>
                    ) : (
                      'Envoyer le code de vérification'
                    )}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetPassword} className="space-y-6">
                  {error && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-sm text-red-600">{error}</p>
                    </div>
                  )}

                  {/* Verification Code */}
                  <div>
                    <label htmlFor="verificationCode" className="block text-sm font-medium text-gray-700 mb-2">
                      Code de vérification (6 chiffres)
                    </label>
                    <input
                      type="text"
                      id="verificationCode"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      className="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent transition-all text-center text-2xl tracking-widest"
                      placeholder="123456"
                      maxLength={6}
                      required
                      disabled={loading}
                    />
                  </div>

                  {/* New Password */}
                  <div>
                    <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 mb-2">
                      Nouveau mot de passe
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <i className="ri-lock-line text-gray-400"></i>
                      </div>
                      <input
                        type="password"
                        id="newPassword"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent transition-all"
                        placeholder="Nouveau mot de passe"
                        required
                        disabled={loading}
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Minimum 8 caractères, avec majuscule, minuscule, chiffre et caractère spécial
                    </p>
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
                      Confirmer le mot de passe
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <i className="ri-lock-line text-gray-400"></i>
                      </div>
                      <input
                        type="password"
                        id="confirmPassword"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent transition-all"
                        placeholder="Confirmer le mot de passe"
                        required
                        disabled={loading}
                      />
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={loading || verificationCode.length !== 6}
                    className="w-full bg-[#FE7C04] text-white py-3 rounded-lg font-semibold hover:bg-[#E56F03] transition-colors shadow-lg hover:shadow-xl whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <span className="flex items-center justify-center gap-2">
                        <i className="ri-loader-4-line animate-spin"></i>
                        Réinitialisation...
                      </span>
                    ) : (
                      'Réinitialiser le mot de passe'
                    )}
                  </button>

                  {/* Back to request new code */}
                  <button
                    type="button"
                    onClick={handleResend}
                    className="w-full text-[#FE7C04] hover:text-[#E56F03] font-medium text-sm"
                  >
                    Renvoyer le code
                  </button>
                </form>
              )}
            </>
          ) : (
            <div className="text-center py-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="ri-mail-check-line text-3xl text-green-600"></i>
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Code envoyé !</h3>
              <p className="text-gray-600 mb-6">
                Nous avons envoyé un code de vérification au <strong>{phone}</strong>
              </p>
              <button
                onClick={handleResend}
                className="text-[#FE7C04] hover:text-[#E56F03] font-medium text-sm cursor-pointer"
              >
                Renvoyer le code
              </button>
            </div>
          )}

          {/* Back to Login */}
          <div className="mt-6 text-center">
            <Link to="/login" className="text-sm text-gray-600 hover:text-[#FE7C04] flex items-center justify-center gap-2">
              <i className="ri-arrow-left-line"></i>
              Retour à la connexion
            </Link>
          </div>
        </div>

        {/* Back to Home */}
        <div className="text-center mt-6">
          <Link to="/" className="text-sm text-gray-600 hover:text-[#FE7C04] flex items-center justify-center gap-2">
            <i className="ri-home-line"></i>
            Retour à l'accueil
          </Link>
        </div>
      </div>
    </div>
  );
}
