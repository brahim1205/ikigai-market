import { Link } from "react-router-dom";

export default function NotFound() {
  
  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen text-center px-4 py-16 bg-gray-50">
      <img 
        src="https://stories.freepiklabs.com/storage/13675/404-Error-01.svg" 
        alt="404 Error"
        className="w-64 h-64 sm:w-80 sm:h-80 lg:w-96 lg:h-96 max-w-full"
      />
      <div className="mt-8">
        <h1 className="text-xl md:text-2xl font-semibold text-gray-800">Oups ! Page non trouvée</h1>
        <Link 
          to="/"
          className="inline-block mt-6 px-6 py-3 bg-[#FF8607FF] text-white font-semibold rounded-lg hover:bg-[#e67800] transition-colors"
        >
          Accueil
        </Link>
      </div>
    </div>
  );
}