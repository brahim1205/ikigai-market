import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import logo from '../../assets/images/logo.png';

export default function ResetPasswordPage() {
  const { resetPassword, loading } = useAuthStore();
  const [phone, setPhone] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      const { error: resetError } = await resetPassword(phone);

      if (resetError) throw resetError;

      setIsSubmitted(true);
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'envoi de l\'email');
    }
  };

  const handleResend = async () => {
    setIsSubmitted(false);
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
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Mot de passe oublié ?</h1>
          <p className="text-gray-600">Pas de souci, nous allons vous aider</p>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          {!isSubmitted ? (
            <>
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="ri-lock-password-line text-3xl text-[#FE7C04]"></i>
                </div>
                <p className="text-sm text-gray-600">
                  Entrez votre numéro de téléphone et nous vous enverrons un lien pour réinitialiser votre mot de passe.
                </p>
              </div>

              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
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
                    'Envoyer le lien de réinitialisation'
                  )}
                </button>
              </form>
            </>
          ) : (
            <div className="text-center py-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="ri-mail-check-line text-3xl text-green-600"></i>
              </div>
              <h3 className="text-xl font-bold text-gray-800 mb-2">Email envoyé !</h3>
              <p className="text-gray-600 mb-6">
                Nous avons envoyé un lien de réinitialisation au <strong>{phone}</strong>
              </p>
              <p className="text-sm text-gray-500 mb-6">
                Vérifiez votre boîte de réception et cliquez sur le lien pour réinitialiser votre mot de passe.
              </p>
              <button
                onClick={handleResend}
                className="text-[#FE7C04] hover:text-[#E56F03] font-medium text-sm cursor-pointer"
              >
                Renvoyer l'email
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
