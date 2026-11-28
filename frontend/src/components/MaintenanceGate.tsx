import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { API_CONFIG } from '../lib/apiConfig';

interface MaintenanceStatus {
  maintenance: boolean;
  message: string;
}

const DEFAULT_MESSAGE =
  'Le site est actuellement en mode maintenance. Nous revenons très bientôt.';

export function MaintenanceGate({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const [status, setStatus] = useState<MaintenanceStatus>({
    maintenance: false,
    message: DEFAULT_MESSAGE,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    const loadMaintenanceStatus = async () => {
      try {
        const response = await fetch(`${API_CONFIG.BASE_URL}/maintenance`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          return;
        }

        const payload = await response.json();
        setStatus({
          maintenance: payload?.data?.maintenance === true,
          message: payload?.data?.message || DEFAULT_MESSAGE,
        });
      } catch (error) {
        if ((error as Error).name !== 'AbortError') {
          setStatus({ maintenance: false, message: DEFAULT_MESSAGE });
        }
      } finally {
        setLoading(false);
      }
    };

    loadMaintenanceStatus();

    return () => controller.abort();
  }, []);

  const canBypassMaintenance =
    location.pathname.startsWith('/admin') ||
    location.pathname === '/login' ||
    location.pathname === '/unauthorized';

  if (loading || !status.maintenance || canBypassMaintenance) {
    return <>{children}</>;
  }

  return (
    <main className="min-h-screen bg-[#F5F5F7] flex items-center justify-center px-4">
      <section className="w-full max-w-xl text-center bg-white border border-gray-200 rounded-xl shadow-sm p-8">
        <div className="mx-auto mb-5 h-16 w-16 rounded-full bg-orange-100 flex items-center justify-center">
          <i className="ri-tools-line text-3xl text-[#FE7C04]"></i>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-3">Site en maintenance</h1>
        <p className="text-gray-600 leading-7">{status.message}</p>
      </section>
    </main>
  );
}
