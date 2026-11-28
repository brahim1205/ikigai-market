import { useCallback, useEffect, useState } from 'react';
import { BellRing, CreditCard, Store, UserRound, Volume2 } from 'lucide-react';
import { useAuthStore } from '@/store/useAuthStore';
import { useToast } from 'components/ui/Toast';
import { AdminPageHeader, Switch, adminButton } from 'components/admin/AdminUI';
import { Field, FormAlert, PasswordInput, TextArea } from 'components/ui/Form';
import { apiRequest, ApiError } from '../../../lib/apiClient';
import { isSoundEnabled, setSoundEnabled, useNotifications } from '../../../hooks/useNotifications';
import {
  DEFAULT_MAINTENANCE_MESSAGE,
  DEFAULT_PAYMENT_TOGGLES,
  PAYMENT_METHOD_TOGGLES,
  pickPaymentToggles,
  validateNewPassword,
  type PaymentToggles,
} from './settingsTypes';

type Tab = 'account' | 'store' | 'payments' | 'notifications';

const TABS: Array<{ id: Tab; label: string; icon: typeof Store }> = [
  { id: 'account', label: 'Compte', icon: UserRound },
  { id: 'store', label: 'Boutique', icon: Store },
  { id: 'payments', label: 'Paiements', icon: CreditCard },
  { id: 'notifications', label: 'Notifications', icon: BellRing },
];

async function fetchSetting<T>(key: string): Promise<T | null> {
  try {
    const payload = await apiRequest<{ data?: { value?: string } }>(`/admin/settings/${key}`);
    return payload?.data?.value ? (JSON.parse(payload.data.value) as T) : null;
  } catch {
    return null;
  }
}

async function saveSetting(key: string, value: unknown, description: string, category: string) {
  await apiRequest('/admin/settings', {
    method: 'PUT',
    body: JSON.stringify({ key, value: JSON.stringify(value), description, category }),
  });
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl bg-white p-6 ring-1 ring-gray-900/5 sm:p-8">
      <h2 className="text-lg font-bold text-gray-900">{title}</h2>
      {description && <p className="mt-1 text-sm text-gray-500">{description}</p>}
      <div className="mt-6">{children}</div>
    </section>
  );
}

/* ---------- Compte ---------- */

function AccountTab() {
  const user = useAuthStore((s) => s.user);
  const setTokens = useAuthStore((s) => s.setTokens);
  const { addToast } = useToast();
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found: Record<string, string> = {};
    if (!form.current) found.current = 'Saisissez votre mot de passe actuel.';
    const weak = validateNewPassword(form.next);
    if (weak) found.next = weak;
    if (form.next !== form.confirm) found.confirm = 'Les deux mots de passe ne correspondent pas.';
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      const res = await apiRequest<{ data?: { access_token?: string } }>('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: form.current, newPassword: form.next }),
      });
      const state = useAuthStore.getState();
      if (res.data?.access_token) setTokens(res.data.access_token, state.refreshToken ?? '');
      setForm({ current: '', next: '', confirm: '' });
      addToast('Mot de passe modifié. Vos autres appareils ont été déconnectés.', 'success', 6000);
    } catch (err) {
      const fieldErrors = (err as ApiError & { fieldErrors?: Record<string, string> }).fieldErrors;
      if (fieldErrors?.currentPassword) setErrors({ current: fieldErrors.currentPassword });
      else if (fieldErrors?.newPassword) setErrors({ next: fieldErrors.newPassword });
      else setErrors({ form: (err as Error).message || 'Modification impossible.' });
    } finally {
      setSaving(false);
    }
  };

  const fullName = `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim();

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Section title="Mes informations" description="Compte utilisé pour vous connecter à l’administration.">
        <dl className="divide-y divide-gray-100 text-sm">
          {[
            { label: 'Nom', value: fullName || '—' },
            { label: 'Téléphone', value: user?.phone || '—' },
            { label: 'Email', value: user?.email || 'Non renseigné' },
            { label: 'Rôle', value: 'Administrateur' },
          ].map((row) => (
            <div key={row.label} className="flex justify-between gap-4 py-3">
              <dt className="text-gray-500">{row.label}</dt>
              <dd className="text-right font-medium text-gray-900">{row.value}</dd>
            </div>
          ))}
        </dl>
      </Section>

      <Section title="Mot de passe" description="8 caractères minimum, avec majuscule, minuscule, chiffre et caractère spécial.">
        <form onSubmit={submit} noValidate className="space-y-4">
          {errors.form && <FormAlert>{errors.form}</FormAlert>}
          <Field label="Mot de passe actuel" error={errors.current}>
            {(ids) => <PasswordInput {...ids} autoComplete="current-password" value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} />}
          </Field>
          <Field label="Nouveau mot de passe" error={errors.next}>
            {(ids) => <PasswordInput {...ids} autoComplete="new-password" value={form.next} onChange={(e) => setForm({ ...form, next: e.target.value })} />}
          </Field>
          <Field label="Confirmer le nouveau mot de passe" error={errors.confirm}>
            {(ids) => <PasswordInput {...ids} autoComplete="new-password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />}
          </Field>
          <button type="submit" disabled={saving} className={adminButton.primary}>
            {saving ? 'Modification…' : 'Changer le mot de passe'}
          </button>
        </form>
      </Section>
    </div>
  );
}

/* ---------- Boutique ---------- */

function StoreTab() {
  const { addToast } = useToast();
  const [stored, setStored] = useState<Record<string, unknown>>({});
  const [maintenance, setMaintenance] = useState(false);
  const [message, setMessage] = useState(DEFAULT_MAINTENANCE_MESSAGE);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSetting<Record<string, unknown>>('store_settings').then((value) => {
      const v = value ?? {};
      setStored(v);
      setMaintenance(v.maintenance === true);
      if (typeof v.maintenanceMessage === 'string' && v.maintenanceMessage.trim()) setMessage(v.maintenanceMessage);
      setLoading(false);
    });
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      // On conserve les autres clés éventuellement présentes dans le réglage
      const next = { ...stored, maintenance, maintenanceMessage: message.trim() || DEFAULT_MAINTENANCE_MESSAGE };
      await saveSetting('store_settings', next, 'Paramètres boutique administrateur', 'store');
      setStored(next);
      addToast(maintenance ? 'Mode maintenance activé : la boutique est fermée aux clients.' : 'Boutique ouverte aux clients.', maintenance ? 'warning' : 'success', 6000);
    } catch (err) {
      addToast((err as Error).message || 'Enregistrement impossible.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="h-64 animate-pulse rounded-3xl bg-gray-100" />;

  return (
    <Section title="Mode maintenance" description="Ferme temporairement la boutique aux clients (inventaire, travaux…). L’administration reste accessible.">
      <div className="space-y-5">
        <div className={`flex items-center justify-between gap-4 rounded-2xl px-4 py-4 ${maintenance ? 'bg-amber-50' : 'bg-gray-50'}`}>
          <div>
            <p className="font-semibold text-gray-900">{maintenance ? 'Boutique fermée' : 'Boutique ouverte'}</p>
            <p className="text-sm text-gray-600">
              {maintenance ? 'Les visiteurs voient le message ci-dessous.' : 'Les clients peuvent commander normalement.'}
            </p>
          </div>
          <Switch checked={maintenance} onChange={setMaintenance} label="Mode maintenance" />
        </div>
        <Field label="Message affiché aux visiteurs" hint={`${message.length}/300`}>
          {(ids) => <TextArea {...ids} rows={3} maxLength={300} value={message} onChange={(e) => setMessage(e.target.value)} />}
        </Field>
        <button type="button" onClick={save} disabled={saving} className={adminButton.primary}>
          {saving ? 'Enregistrement…' : 'Enregistrer'}
        </button>
      </div>
    </Section>
  );
}

/* ---------- Paiements ---------- */

function PaymentsTab() {
  const { addToast } = useToast();
  const [toggles, setToggles] = useState<PaymentToggles>(DEFAULT_PAYMENT_TOGGLES);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    localStorage.removeItem('paymentSettings'); // anciennes données locales (pouvaient contenir des clés)
    fetchSetting<Record<string, unknown>>('payment_settings').then((value) => {
      if (value) setToggles(pickPaymentToggles(value));
      setLoading(false);
    });
  }, []);

  const noneEnabled = !toggles.orangeMoneyEnabled && !toggles.waveEnabled && !toggles.cashEnabled;

  const save = async () => {
    setSaving(true);
    try {
      await saveSetting('payment_settings', pickPaymentToggles(toggles), 'Paramètres de paiement admin', 'payment');
      addToast('Moyens de paiement enregistrés.', 'success');
    } catch (err) {
      addToast((err as Error).message || 'Enregistrement impossible.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="h-64 animate-pulse rounded-3xl bg-gray-100" />;

  return (
    <Section title="Moyens de paiement" description="Ce que les clients peuvent choisir au moment de commander. Les paiements en ligne passent par PayTech.">
      <ul className="space-y-3">
        {PAYMENT_METHOD_TOGGLES.map((m) => (
          <li key={m.key} className="flex items-center justify-between gap-4 rounded-2xl bg-gray-50 px-4 py-3">
            <div className="flex items-center gap-3">
              {m.image ? (
                <img src={m.image} alt="" className="h-9 w-9 rounded-xl bg-white object-contain p-1.5 ring-1 ring-gray-900/10" />
              ) : (
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-white ring-1 ring-gray-900/10">
                  <Store className="h-4 w-4 text-gray-600" aria-hidden="true" />
                </span>
              )}
              <div>
                <p className="font-medium text-gray-900">{m.label}</p>
                <p className="text-xs text-gray-500">{m.description}</p>
              </div>
            </div>
            <Switch checked={toggles[m.key]} onChange={(v) => setToggles({ ...toggles, [m.key]: v })} label={m.label} />
          </li>
        ))}
      </ul>
      {noneEnabled && (
        <div className="mt-4">
          <FormAlert>Aucun moyen de paiement actif : plus personne ne pourra commander.</FormAlert>
        </div>
      )}
      <button type="button" onClick={save} disabled={saving || noneEnabled} className={`${adminButton.primary} mt-6`}>
        {saving ? 'Enregistrement…' : 'Enregistrer'}
      </button>
    </Section>
  );
}

/* ---------- Notifications ---------- */

function NotificationsTab() {
  const { isConnected, sendTestNotification, requestNotificationPermission } = useNotifications();
  const { addToast } = useToast();
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    'Notification' in window ? Notification.permission : 'unsupported'
  );
  const [sound, setSound] = useState(isSoundEnabled);

  const enable = async () => {
    await requestNotificationPermission();
    setPermission('Notification' in window ? Notification.permission : 'unsupported');
  };

  const test = useCallback(async () => {
    await sendTestNotification();
    addToast('Notification de test envoyée : elle doit apparaître dans la cloche.', 'info');
  }, [sendTestNotification, addToast]);

  return (
    <Section title="Notifications" description="Vous êtes prévenu en direct des nouvelles commandes, des paiements, des inscriptions et des ruptures de stock.">
      <ul className="space-y-3">
        <li className="flex items-center justify-between gap-4 rounded-2xl bg-gray-50 px-4 py-3">
          <div>
            <p className="font-medium text-gray-900">Connexion en direct</p>
            <p className="text-xs text-gray-500">Reçoit les événements tant qu’une page de l’administration est ouverte.</p>
          </div>
          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${isConnected ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-200 text-gray-600'}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-gray-400'}`} aria-hidden="true" />
            {isConnected ? 'Connectée' : 'Reconnexion…'}
          </span>
        </li>
        <li className="flex items-center justify-between gap-4 rounded-2xl bg-gray-50 px-4 py-3">
          <div>
            <p className="font-medium text-gray-900">Alertes du navigateur</p>
            <p className="text-xs text-gray-500">
              {permission === 'granted'
                ? 'Activées sur ce navigateur, même onglet en arrière-plan.'
                : permission === 'denied'
                  ? 'Bloquées : autorisez les notifications pour ce site dans les réglages du navigateur.'
                  : permission === 'unsupported'
                    ? 'Non prises en charge par ce navigateur.'
                    : 'Affiche une alerte système à chaque nouvelle commande.'}
            </p>
          </div>
          {permission === 'default' ? (
            <button type="button" onClick={enable} className={adminButton.secondary}>
              Activer
            </button>
          ) : (
            <span className="text-xs font-semibold text-gray-500">{permission === 'granted' ? 'Actives' : '—'}</span>
          )}
        </li>
        <li className="flex items-center justify-between gap-4 rounded-2xl bg-gray-50 px-4 py-3">
          <div className="flex items-center gap-3">
            <Volume2 className="h-5 w-5 text-gray-400" aria-hidden="true" />
            <div>
              <p className="font-medium text-gray-900">Son</p>
              <p className="text-xs text-gray-500">Un court signal sonore à chaque notification (sur cet appareil).</p>
            </div>
          </div>
          <Switch
            checked={sound}
            onChange={(v) => {
              setSound(v);
              setSoundEnabled(v);
            }}
            label="Son des notifications"
          />
        </li>
      </ul>
      <button type="button" onClick={test} className={`${adminButton.secondary} mt-6`}>
        Envoyer une notification de test
      </button>
    </Section>
  );
}

export default function AdminSettingsPage() {
  const [tab, setTab] = useState<Tab>('account');

  return (
    <>
      <AdminPageHeader title="Paramètres" subtitle="Votre compte, la boutique, les paiements et les notifications." />

      <nav aria-label="Sections des paramètres" className="mb-6 flex gap-1 overflow-x-auto border-b border-gray-200">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-current={tab === id ? 'page' : undefined}
            className={`-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-semibold transition ${
              tab === id ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
          </button>
        ))}
      </nav>

      {tab === 'account' && <AccountTab />}
      {tab === 'store' && <StoreTab />}
      {tab === 'payments' && <PaymentsTab />}
      {tab === 'notifications' && <NotificationsTab />}
    </>
  );
}
