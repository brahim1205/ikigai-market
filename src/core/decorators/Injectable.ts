// Décorateur simple pour marquer les classes comme injectables
export function Injectable() {
  return function (target: any) {
    // Marquer la classe comme injectable (pour la documentation)
    target.__injectable = true;
  };
}