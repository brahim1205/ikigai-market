import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FolderOpen, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useAuthStore } from 'store/useAuthStore';
import { ConfirmDialog } from 'components/ui';
import { useToast } from 'components/ui/Toast';
import { AdminPageHeader, Switch, adminButton } from 'components/admin/AdminUI';
import { getCategoryService, ApiError, type Category } from '../../../services/categoryService';
import { formatCategoryName, sizedImage } from '../../../lib/product';
import CategoryFormModal from './components/CategoryFormModal';
import { DEFAULT_COLOR, DEFAULT_ICON, EMPTY_CATEGORY_FORM, type CategoryFormData } from './categoryOptions';

const errorMessage = (err: unknown, fallback: string) => (err instanceof Error && err.message ? err.message : fallback);

export default function CategoriesPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { addToast } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<Category | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Category | null>(null);
  const [togglingId, setTogglingId] = useState<number | null>(null);

  const handleAuthError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.code === 401) {
        navigate('/login');
        return true;
      }
      return false;
    },
    [navigate]
  );

  const load = useCallback(async () => {
    try {
      setLoadError('');
      const res = await getCategoryService().getCategories({ limit: 100, sort_by: 'display_order', sort_order: 'asc' });
      setCategories(res.data ?? []);
    } catch (err) {
      if (!handleAuthError(err)) setLoadError(errorMessage(err, 'Les rayons n’ont pas pu être chargés.'));
    } finally {
      setLoading(false);
    }
  }, [handleAuthError]);

  useEffect(() => {
    if (user?.role === 'admin') load();
  }, [user, load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? categories.filter((c) => c.name.toLowerCase().includes(q) || c.slug?.includes(q)) : categories;
  }, [categories, query]);

  const totals = useMemo(
    () => ({
      count: categories.length,
      visible: categories.filter((c) => c.is_active).length,
      products: categories.reduce((sum, c) => sum + (c.product_count ?? 0), 0),
    }),
    [categories]
  );

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (category: Category) => {
    setEditing(category);
    setFormOpen(true);
  };

  const save = async (data: CategoryFormData, image: File | null) => {
    setSaving(true);
    const payload = {
      name: data.name,
      slug: data.slug,
      description: data.description.trim() || undefined,
      display_order: Number(data.display_order),
      is_active: data.is_active,
    };
    try {
      const service = getCategoryService();
      // L'icône et la couleur ne sont envoyées qu'à la création (champs exigés par l'API, plus affichés)
      const saved = editing
        ? await service.updateCategory(editing.id, payload)
        : await service.createCategory({ ...payload, icon: DEFAULT_ICON, color: DEFAULT_COLOR });

      const id = saved?.id ?? editing?.id;
      if (image && id) {
        try {
          await service.uploadCategoryImage(id, image);
        } catch (err) {
          addToast(`Rayon enregistré, mais la photo n’a pas pu être envoyée : ${errorMessage(err, 'erreur inconnue')}`, 'warning', 7000);
        }
      }

      addToast(editing ? `Rayon « ${formatCategoryName(data.name)} » mis à jour` : `Rayon « ${formatCategoryName(data.name)} » créé`, 'success');
      setFormOpen(false);
      await load();
    } catch (err) {
      if (!handleAuthError(err)) addToast(errorMessage(err, 'Enregistrement impossible.'), 'error', 7000);
    } finally {
      setSaving(false);
    }
  };

  const toggleVisibility = async (category: Category) => {
    setTogglingId(category.id);
    // Mise à jour optimiste, annulée en cas d'échec
    setCategories((prev) => prev.map((c) => (c.id === category.id ? { ...c, is_active: !c.is_active } : c)));
    try {
      await getCategoryService().updateCategory(category.id, { is_active: !category.is_active });
      addToast(`${formatCategoryName(category.name)} : ${category.is_active ? 'masqué' : 'visible'} sur la boutique`, 'success', 2500);
    } catch (err) {
      setCategories((prev) => prev.map((c) => (c.id === category.id ? { ...c, is_active: category.is_active } : c)));
      if (!handleAuthError(err)) addToast(errorMessage(err, 'Modification impossible.'), 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const askDelete = (category: Category) => {
    if ((category.product_count ?? 0) > 0) {
      addToast(
        `« ${formatCategoryName(category.name)} » contient ${category.product_count} produit(s). Déplacez-les d’abord vers un autre rayon (Catalogue : sélectionnez-les puis « Changer la catégorie »).`,
        'warning',
        9000
      );
      return;
    }
    setToDelete(category);
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await getCategoryService().deleteCategory(toDelete.id);
      addToast(`Rayon « ${formatCategoryName(toDelete.name)} » supprimé`, 'success');
      await load();
    } catch (err) {
      if (!handleAuthError(err)) addToast(errorMessage(err, 'Suppression impossible.'), 'error');
    } finally {
      setToDelete(null);
    }
  };

  if (user && user.role !== 'admin') {
    return <p className="py-20 text-center text-gray-600">Accès réservé aux administrateurs.</p>;
  }

  return (
    <>
      <AdminPageHeader
        title="Rayons"
        subtitle="Organisez les produits de la boutique par catégorie."
        actions={
          <button type="button" onClick={openCreate} className={adminButton.brand}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Nouveau rayon
          </button>
        }
      />

      <dl className="mb-6 grid grid-cols-3 gap-3 sm:max-w-xl">
        {[
          { label: 'Rayons', value: totals.count },
          { label: 'Visibles', value: totals.visible },
          { label: 'Produits rangés', value: totals.products },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl bg-white px-4 py-3 ring-1 ring-gray-900/5">
            <dt className="text-xs text-gray-500">{s.label}</dt>
            <dd className="text-xl font-bold text-gray-900">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="overflow-hidden rounded-3xl bg-white ring-1 ring-gray-900/5">
        <div className="border-b border-gray-100 p-4">
          <label className="relative block max-w-sm">
            <span className="sr-only">Rechercher un rayon</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un rayon…"
              className="h-10 w-full rounded-full border-0 bg-gray-100 pl-10 pr-4 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
          </label>
        </div>

        {loading ? (
          <div className="space-y-2 p-4" aria-busy="true">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-2xl bg-gray-50" />
            ))}
          </div>
        ) : loadError ? (
          <div role="alert" className="p-10 text-center">
            <p className="text-gray-700">{loadError}</p>
            <button type="button" onClick={load} className={`${adminButton.secondary} mt-4`}>
              Réessayer
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <FolderOpen className="mx-auto h-8 w-8 text-gray-300" aria-hidden="true" />
            <p className="mt-3 font-medium text-gray-900">{query ? 'Aucun rayon ne correspond.' : 'Aucun rayon pour l’instant.'}</p>
            {!query && (
              <button type="button" onClick={openCreate} className={`${adminButton.primary} mt-5`}>
                Créer le premier rayon
              </button>
            )}
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50/70 text-left text-xs font-medium text-gray-500">
              <tr>
                <th scope="col" className="px-4 py-3 sm:px-6">Rayon</th>
                <th scope="col" className="hidden px-4 py-3 md:table-cell">Produits</th>
                <th scope="col" className="hidden px-4 py-3 md:table-cell">Ordre</th>
                <th scope="col" className="px-4 py-3">Visible</th>
                <th scope="col" className="px-4 py-3 text-right sm:px-6">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((category) => (
                <tr key={category.id} className="hover:bg-gray-50/60">
                  <td className="px-4 py-3 sm:px-6">
                    <div className="flex items-center gap-3">
                      {category.image ? (
                        <img src={sizedImage(category.image, 96)} alt="" className="h-11 w-11 shrink-0 rounded-xl object-cover" />
                      ) : (
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gray-100 text-sm font-bold text-gray-500">
                          {formatCategoryName(category.name).charAt(0)}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900">{formatCategoryName(category.name)}</p>
                        <p className="truncate text-xs text-gray-500">
                          {category.name !== formatCategoryName(category.name) && <span>saisi « {category.name} » · </span>}
                          {category.slug}
                          <span className="md:hidden"> · {category.product_count ?? 0} produit(s)</span>
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="hidden px-4 py-3 text-gray-700 md:table-cell">{category.product_count ?? 0}</td>
                  <td className="hidden px-4 py-3 text-gray-700 md:table-cell">{category.display_order ?? 0}</td>
                  <td className="px-4 py-3">
                    <Switch
                      checked={category.is_active}
                      disabled={togglingId === category.id}
                      onChange={() => toggleVisibility(category)}
                      label={`${formatCategoryName(category.name)} visible sur la boutique`}
                    />
                  </td>
                  <td className="px-4 py-3 sm:px-6">
                    <div className="flex justify-end gap-1">
                      <button type="button" onClick={() => openEdit(category)} className={adminButton.icon} aria-label={`Modifier ${formatCategoryName(category.name)}`}>
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => askDelete(category)}
                        className={`${adminButton.icon} hover:bg-red-50 hover:text-red-600`}
                        aria-label={`Supprimer ${formatCategoryName(category.name)}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {formOpen && (
        <CategoryFormModal
          isEditing={!!editing}
          initial={
            editing
              ? {
                  name: editing.name,
                  slug: editing.slug ?? '',
                  description: editing.description ?? '',
                  display_order: String(editing.display_order ?? 0),
                  is_active: editing.is_active,
                }
              : { ...EMPTY_CATEGORY_FORM, display_order: String(categories.length) }
          }
          currentImage={editing?.image ?? null}
          saving={saving}
          onSubmit={save}
          onClose={() => setFormOpen(false)}
        />
      )}

      <ConfirmDialog
        isOpen={!!toDelete}
        title="Supprimer ce rayon ?"
        message={`« ${toDelete ? formatCategoryName(toDelete.name) : ''} » sera retiré de la boutique. Il ne contient aucun produit.`}
        confirmText="Supprimer"
        cancelText="Annuler"
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
        variant="danger"
      />
    </>
  );
}
