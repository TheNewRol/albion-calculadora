/* Llamadas a la API de precios: con tiempo límite y reintentos acotados (son GET, repetirlas no hace daño). */
const API_TIMEOUT = 20000,
  API_TRIES = 3,
  API_LIMIT_WAIT = 30000,
  API_BACKOFF = 1000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/* espera creciente con una parte aleatoria, para que no reintenten todos a la vez */
const backoff = (attempt) => API_BACKOFF * 2 ** attempt * (0.5 + Math.random() / 2);
async function getJSON(url) {
  let error;
  for (let attempt = 0; attempt < API_TRIES; attempt++) {
    let response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(API_TIMEOUT) });
    } catch (e) {
      error = e.name === "TimeoutError" ? Error("la API tarda demasiado") : e;
    }
    if (response) {
      if (response.ok) return response.json();
      if (response.status === 429) {
        error = Error("La API sigue limitando; prueba en unos minutos");
        if (attempt < API_TRIES - 1) {
          status("Límite de la API: espero 30 s…");
          await sleep(API_LIMIT_WAIT);
        }
        continue;
      }
      error = Error("La API respondió " + response.status);
      if (response.status < 500) throw error;
    }
    if (attempt < API_TRIES - 1) await sleep(backoff(attempt));
  }
  throw error;
}
