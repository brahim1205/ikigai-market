export interface BulkItemResult {
  product_id: number;
  success: boolean;
  error?: string;
}

export interface BulkResponseData {
  success_count: number;
  error_count: number;
  results: BulkItemResult[];
}

export interface BulkLabels {
  /** Nom de l'opération, ex. "Activation" */
  action: string;
  /** Participe passé pluriel, ex. "activé(s)" */
  done: string;
  /** Infinitif passif, ex. "être activés" */
  could: string;
}

export interface BulkSummary {
  ok: boolean;
  title: string;
  message: string;
  successfulIds: number[];
}

/** Transforme la réponse d'une opération groupée en message utilisateur. */
export const summarizeBulkResult = (data: BulkResponseData, labels: BulkLabels): BulkSummary => {
  const successfulIds = data.results.filter((r) => r.success).map((r) => r.product_id);

  if (data.error_count === 0) {
    return {
      ok: true,
      title: `${labels.action} réussie`,
      message: `${data.success_count} produit(s) ${labels.done} avec succès.`,
      successfulIds,
    };
  }

  const errors = data.results
    .filter((r) => !r.success)
    .map((r) => `Produit ${r.product_id}: ${r.error}`)
    .join('\n');

  return data.success_count > 0
    ? {
        ok: false,
        title: `${labels.action} partielle`,
        message: `Certains produits n'ont pas pu ${labels.could}:\n${errors}\n\n${data.success_count} produit(s) ${labels.done} avec succès.`,
        successfulIds,
      }
    : {
        ok: false,
        title: `Erreur : ${labels.action.toLowerCase()}`,
        message: `Aucun produit n'a pu ${labels.could.replace(/s$/, '')}:\n${errors}`,
        successfulIds,
      };
};
