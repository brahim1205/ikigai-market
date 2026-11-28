import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore';
import logo from '../../assets/images/logo.png';

export default function LoginPage() {
  const navigate = useNavigate();
  const { signIn, loading } = useAuthStore();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState({ identifier: '', password: '', general: '' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({ identifier: '', password: '', general: '' });

    // Déterminer si c'est un email ou un téléphone
    const isEmail = identifier.includes('@');
    
    try {
      const { error: signInError } = await signIn(
        isEmail ? '' : identifier,  // phone (vide si email)
        password,
        isEmail ? identifier : undefined  // email (undefined si phone)
      );

      if (signInError) throw signInError;

      // Connexion réussie - attendre un petit délai pour que le state soit mis à jour
      // puis récupérer l'utilisateur depuis le store
      setTimeout(() => {
        const user = useAuthStore.getState().user;
        if (user) {
          switch (user.role) {
            case 'admin':
              navigate('/admin');
              break;
            case 'client':
              navigate('/');
              break;
            default:
              navigate('/unauthorized');
              break;
          }
        } else {
          // Fallback: essayer de récupérer depuis le localStorage
          const storedAuth = localStorage.getItem('auth-storage');
          if (storedAuth) {
            try {
              const parsed = JSON.parse(storedAuth);
              if (parsed.state?.user) {
                const role = parsed.state.user.role;
                if (role === 'admin') {
                  navigate('/admin');
                } else {
                  navigate('/');
                }
                return;
              }
            } catch (e) {
              console.error('Error parsing auth storage:', e);
            }
          }
          navigate('/unauthorized');
        }
      }, 100);
    } catch (err: any) {
      // Gérer les erreurs de champ
      if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
        setErrors({
          identifier: err.fieldErrors.phone || err.fieldErrors.email || '',
          password: err.fieldErrors.password || '',
          general: ''
        });
      } else {
        setErrors({
          identifier: '',
          password: '',
          general: err.message || 'Erreur lors de la connexion'
        });
      }
    }
  };

  // Social login removed - using backend authentication only

  return (
    <div className="h-screen bg-orange-50 flex items-center justify-center px-4 py-6 overflow-hidden">

      <div className="w-full max-w-md">
        {/* Logo Section */}
        <div className="text-center">
          <Link to="/" className="inline-block">
            <img
              src={logo}
              alt="IKIGAÏ Market"
              className="h-24 w-auto mx-auto hover:scale-105 transition-transform duration-300"
            />
          </Link>
          <h1 className="text-3xl font-bold text-gray-800">Bienvenue !</h1>
          <p className="text-gray-600">Connectez-vous à votre compte</p>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          {errors.general && (
            <div className="mb-6 p-4 bg-red-100 border-2 border-red-500 rounded-lg shadow-md">
              <div className="flex items-center">
                <i className="ri-error-warning-line text-red-600 text-lg mr-2"></i>
                <p className="text-red-800 font-semibold text-sm">{errors.general}</p>
              </div>
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email ou Téléphone */}
            <div>
              <label htmlFor="identifier" className="block text-sm font-medium text-gray-700 mb-2">
                Email ou Numéro de téléphone
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <i className="ri-mail-line text-gray-400"></i>
                </div>
                <input
                  type="text"
                  id="identifier"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent transition-all"
                  placeholder="+221 XX XXX XX XX"
                  disabled={loading}
                />
              </div>
              {errors.identifier && (
                <p className="mt-1 text-sm text-red-600">{errors.identifier}</p>
              )}
            </div>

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
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#FE7C04] focus:border-transparent transition-all"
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

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between">
              <label className="flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 text-[#FE7C04] border-gray-300 rounded focus:ring-[#FE7C04] cursor-pointer"
                />
                <span className="ml-2 text-sm text-gray-600">Se souvenir de moi</span>
              </label>
              <Link to="/reset-password" className="text-sm text-[#FE7C04] hover:text-[#E56F03] font-medium">
                Mot de passe oublié ?
              </Link>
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
                  Connexion...
                </span>
              ) : (
                'Se connecter'
              )}
            </button>
          </form>

          {/* Additional Info */}
          <div className="mt-6 p-4 bg-orange-50 rounded-lg">
            <div className="flex items-center gap-2 text-orange-800">
              <i className="ri-information-line text-lg"></i>
              <p className="text-sm font-medium">Connexion sécurisée</p>
            </div>
            <p className="text-xs text-orange-700 mt-1">
              Vos données sont protégées et chiffrées
            </p>
          </div>

          {/* Sign Up Link */}
          <p className="mt-6 text-center text-sm text-gray-600">
            Pas encore de compte ?{' '}
            <Link to="/register" className="text-[#FE7C04] hover:text-[#E56F03] font-semibold">
              Créer un compte
            </Link>
          </p>
        </div>

        {/* Back to Home */}
        <div className="text-center mt-4">
          <Link to="/" className="text-sm text-gray-600 hover:text-[#FE7C04] flex items-center justify-center gap-2">
            <i className="ri-arrow-left-line"></i>
            Retour à l'accueil
          </Link>
        </div>
      </div>
    </div>
  );
}
