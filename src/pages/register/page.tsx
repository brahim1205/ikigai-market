import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import { useErrorToast, useSuccessToast } from '../../components/ui/Toast';
import logo from '../../assets/images/logo.png';

export default function RegisterPage() {
  const navigate = useNavigate();
  const { signUp, loading } = useAuthStore();
  const showErrorToast = useErrorToast();
  const showSuccessToast = useSuccessToast();
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({
    fullName: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
    acceptTerms: '',
    general: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setErrors({
      fullName: '',
      phone: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptTerms: '',
      general: ''
    });

    if (formData.password !== formData.confirmPassword) {
      setErrors(prev => ({ ...prev, confirmPassword: 'Les mots de passe ne correspondent pas' }));
      return;
    }

    if (!formData.acceptTerms) {
      setErrors(prev => ({ ...prev, acceptTerms: 'Veuillez accepter les conditions d\'utilisation' }));
      return;
    }

    try {
      const { error: signUpError } = await signUp(
        formData.phone,
        formData.password,
        formData.fullName,
        formData.email || undefined
      );

      if (signUpError) throw signUpError;

      // Inscription réussie - afficher message et redirection selon le rôle
      showSuccessToast('Compte créé avec succès !');
      const user = useAuthStore.getState().user;
      if (user) {
        switch (user.role) {
          case 'ADMIN':
            navigate('/admin');
            break;
          case 'USER':
            navigate('/account');
            break;
          case 'MANAGER':
            navigate('/admin'); // Pour l'instant, manager utilise admin
            break;
          default:
            navigate('/unauthorized');
            break;
        }
      } else {
        navigate('/unauthorized');
      }
    } catch (err: any) {
      // Vérifier d'abord si c'est une erreur "Utilisateur déjà existant"
      if (err.message?.includes('Utilisateur déjà existant') || err.code === 'AUTH_USER_ALREADY_EXISTS') {
        setErrors(prev => ({ ...prev, phone: 'Ce numéro de téléphone est déjà utilisé' }));
      }
      // Gérer les erreurs de champ de validation
      else if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
        const mappedErrors = {
          fullName: err.fieldErrors.full_name || '',
          phone: err.fieldErrors.phone || '',
          email: err.fieldErrors.email || '',
          password: err.fieldErrors.password || '',
          confirmPassword: '',
          acceptTerms: '',
          general: ''
        };
        setErrors(mappedErrors);
      } else {
        // Erreur globale - afficher avec toast
        showErrorToast(err.message || 'Erreur lors de l\'inscription');
        setErrors({
          fullName: '',
          phone: '',
          email: '',
          password: '',
          confirmPassword: '',
          acceptTerms: '',
          general: ''
        });
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  // Social login removed - using backend authentication only

  return (
    <div className="h-screen bg-gradient-to-br from-orange-50 via-white to-orange-50 flex items-center justify-center px-4 py-6 overflow-hidden">
      <div className="w-full max-w-md">
        {/* Logo Section */}
        <div className="text-center mb-4">
          <Link to="/" className="inline-block">
            <img
              src={logo}
              alt="IKIGAÏ Market"
              className="h-24 w-auto mx-auto mb-1 hover:scale-105 transition-transform duration-300"
            />
          </Link>
          <h1 className="text-3xl font-bold text-gray-800 mb-0.5">Créer un compte</h1>
          <p className="text-gray-600">Rejoignez IKIGAÏ Market dès aujourd'hui</p>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl shadow-xl p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name */}
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 mb-2">
                Nom complet
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <i className="ri-user-line text-gray-400"></i>
                </div>
                <input
                  type="text"
                  id="fullName"
                  name="fullName"
                  value={formData.fullName}
                  onChange={handleChange}
                  className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent transition-all"
                  placeholder="Jean Dupont"
                  disabled={loading}
                />
              </div>
              {errors.fullName && (
                <p className="mt-1 text-sm text-red-600">{errors.fullName}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email (optionnel)
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <i className="ri-mail-line text-gray-400"></i>
                </div>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent transition-all"
                  placeholder="jean@example.com"
                  disabled={loading}
                />
              </div>
              {errors.email && (
                <p className="mt-1 text-sm text-red-600">{errors.email}</p>
              )}
            </div>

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
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="block w-full pl-10 pr-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent transition-all"
                  placeholder="+221 XX XXX XX XX"
                  disabled={loading}
                />
              </div>
              {errors.phone && (
                <p className="mt-1 text-sm text-red-600">{errors.phone}</p>
              )}
            </div>

            {/* Password Fields - Side by Side */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Password */}
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                  Mot de passe
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <i className="ri-lock-line text-gray-400"></i>
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    className="block w-full pl-10 pr-12 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent transition-all"
                    placeholder="••••••••"
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center cursor-pointer"
                  >
                    <i className={`${showPassword ? 'ri-eye-off-line' : 'ri-eye-line'} text-gray-400 hover:text-gray-600`}></i>
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-sm text-red-600">{errors.password}</p>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-2">
                  Confirmer
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <i className="ri-lock-line text-gray-400"></i>
                  </div>
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    id="confirmPassword"
                    name="confirmPassword"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    className="block w-full pl-10 pr-12 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent transition-all"
                    placeholder="••••••••"
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center cursor-pointer"
                  >
                    <i className={`${showConfirmPassword ? 'ri-eye-off-line' : 'ri-eye-line'} text-gray-400 hover:text-gray-600`}></i>
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1 text-sm text-red-600">{errors.confirmPassword}</p>
                )}
              </div>
            </div>

            {/* Terms & Conditions */}
            <div>
              <label className="flex items-start cursor-pointer">
                <input
                  type="checkbox"
                  name="acceptTerms"
                  checked={formData.acceptTerms}
                  onChange={handleChange}
                  className="w-4 h-4 mt-1 text-[#FE7C04] border-gray-300 rounded focus:ring-[#FE7C04] cursor-pointer"
                  disabled={loading}
                />
                <span className="ml-2 text-sm text-gray-600">
                  J'accepte les{' '}
                  <a href="#" className="text-[#FE7C04] hover:text-[#E56F03] font-medium">
                    conditions d'utilisation
                  </a>
                  {' '}et la{' '}
                  <a href="#" className="text-[#FE7C04] hover:text-[#E56F03] font-medium">
                    politique de confidentialité
                  </a>
                </span>
              </label>
              {errors.acceptTerms && (
                <p className="mt-1 text-sm text-red-600">{errors.acceptTerms}</p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#FE7C04] text-white py-2.5 rounded-lg font-semibold hover:bg-[#E56F03] transition-colors shadow-lg hover:shadow-xl whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <i className="ri-loader-4-line animate-spin"></i>
                  Création...
                </span>
              ) : (
                'Créer mon compte'
              )}
            </button>
          </form>


          {/* Login Link */}
          <p className="mt-4 text-center text-sm text-gray-600">
            Vous avez déjà un compte ?{' '}
            <Link to="/login" className="text-[#FE7C04] hover:text-[#E56F03] font-semibold">
              Se connecter
            </Link>
          </p>
        </div>

        {/* Back to Home */}
        <div className="text-center mt-2 mb-18">
          <Link to="/" className="text-sm text-gray-600 hover:text-[#FE7C04] flex items-center justify-center gap-2">
            <i className="ri-arrow-left-line"></i>
            Retour à l'accueil
          </Link>
        </div>
      </div>
    </div>
  );
}
