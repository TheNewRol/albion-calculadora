/* Avisos hacia arriba: las capas de abajo informan sin conocer la interfaz ni a quién las usa. */
const invalidators = [];
/* se llama cuando cambia un dato que deja viejos los resultados ya calculados; key = ajuste cambiado */
const onInvalidate = (fn) => invalidators.push(fn);
const invalidate = (key) => invalidators.forEach((fn) => fn(key));
/* la interfaz los sustituye al arrancar */
let status = () => {};
let notify = () => {};
