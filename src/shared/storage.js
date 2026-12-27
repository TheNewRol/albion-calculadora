/* Único punto que toca localStorage. Puede no existir o fallar: la app sigue funcionando sin guardar.
   Las claves "albion-*" son datos del usuario: solo se cambian de forma aditiva. */
const store = {
  readText(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  },
  writeText(key, text) {
    try {
      localStorage.setItem(key, text);
      return true;
    } catch (e) {
      return false;
    }
  },
  /* si lo guardado está roto o es de otro tipo, se usa el valor por defecto */
  read(key, fallback) {
    try {
      const value = JSON.parse(store.readText(key));
      return value && typeof value === "object" && Array.isArray(value) === Array.isArray(fallback) ? value : fallback;
    } catch (e) {
      return fallback;
    }
  },
  write: (key, value) => store.writeText(key, JSON.stringify(value)),
};
