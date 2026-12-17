// Ajusta estos datos antes de compartir la página.
const evento = {
  inicio: "2027-01-09T16:00:00-06:00",
  zona: "America/Chicago",
  nombreLugar: "",
  direccion: "",
  enlaceMapa: "",
  whatsapp: "", // Solo el código de país y el número.
  listaLia: "",
  listaMateo: ""
};

const $ = (id) => document.getElementById(id);
const titulo = "Baby shower de Lia Isabel y Mateo Andrés";
const escena = $("escena");
const botonMovimiento = $("movimiento");
const reducir = window.matchMedia("(prefers-reduced-motion: reduce)");
let pausado = false;

function centrar() {
  escena.style.setProperty("--x", 0);
  escena.style.setProperty("--y", 0);
}
function ajustarMovimiento() {
  $("inicio").classList.toggle("pausada", pausado || reducir.matches);
  botonMovimiento.hidden = reducir.matches;
  botonMovimiento.textContent = pausado ? "Reanudar movimiento" : "Pausar movimiento";
  if (pausado || reducir.matches) centrar();
}
ajustarMovimiento();
reducir.addEventListener("change", ajustarMovimiento);
botonMovimiento.addEventListener("click", () => {
  pausado = !pausado;
  ajustarMovimiento();
});
escena.addEventListener("pointermove", (e) => {
  if (pausado || reducir.matches || e.pointerType === "touch") return;
  const rect = escena.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const normalizar = (n) => Math.max(-1, Math.min(1, n * 2 - 1));
  escena.style.setProperty("--x", normalizar((e.clientX - rect.left) / rect.width).toFixed(3));
  escena.style.setProperty("--y", normalizar((e.clientY - rect.top) / rect.height).toFixed(3));
});
["pointerleave", "pointercancel"].forEach((tipo) => escena.addEventListener(tipo, centrar));

function activarEnlace(id, valor) {
  try {
    const url = new URL(valor.trim());
    if (url.protocol !== "https:") return false;
    $(id).href = url.href;
    $(id).hidden = false;
    return true;
  } catch {
    return false;
  }
}
const lugar = [evento.nombreLugar.trim(), evento.direccion.trim()].filter(Boolean).join(", ");
if (lugar) $("lugar").textContent = lugar;
if (!activarEnlace("mapa", evento.enlaceMapa) && evento.direccion.trim()) {
  activarEnlace("mapa", "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(lugar));
}
const listaLia = activarEnlace("lista-lia", evento.listaLia);
const listaMateo = activarEnlace("lista-mateo", evento.listaMateo);
$("regalos").hidden = !listaLia && !listaMateo;

const inicio = new Date(evento.inicio);
if (Number.isFinite(inicio.getTime())) {
  const formato = (opciones) => new Intl.DateTimeFormat("es-US", {
    timeZone: evento.zona, ...opciones
  }).format(inicio);
  const fecha = formato({ dateStyle: "full" });
  $("fecha").textContent = fecha[0].toUpperCase() + fecha.slice(1) + " · " + formato({ timeStyle: "short" });
  $("fecha").dateTime = evento.inicio;
  $("dia").textContent = formato({ day: "2-digit" });
  $("mes").textContent = formato({ month: "long" }) + " · " + formato({ year: "numeric" });

  let reloj;
  function actualizar() {
    const s = Math.ceil((inicio - Date.now()) / 1000);
    $("cuenta").hidden = s <= 0;
    if (s <= 0) {
      window.clearInterval(reloj);
      return false;
    }
    const partes = {
      dias: Math.floor(s / 86400), horas: Math.floor(s / 3600) % 24,
      minutos: Math.floor(s / 60) % 60, segundos: s % 60
    };
    for (const [id, n] of Object.entries(partes)) $(id).textContent = String(n).padStart(2, "0");
    return true;
  }
  if (actualizar()) reloj = window.setInterval(actualizar, 1000);

  $("calendario").hidden = false;
  $("calendario").addEventListener("click", () => {
    const fechaICS = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
    const textoICS = (s) => s.replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/[,;]/g, "\\$&");
    const lineas = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//FR Creative Studio//Invitacion//ES",
      "BEGIN:VEVENT", "UID:lia-mateo-" + inicio.getTime() + "@frcreative.local",
      "DTSTAMP:" + fechaICS(new Date()), "DTSTART:" + fechaICS(inicio),
      "SUMMARY:" + textoICS(titulo), ...(lugar ? ["LOCATION:" + textoICS(lugar)] : []),
      "END:VEVENT", "END:VCALENDAR", ""
    ];
    const archivo = new Blob([lineas.join("\r\n")], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(archivo);
    const a = document.createElement("a");
    a.href = url;
    a.download = "baby-shower-lia-y-mateo.ics";
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  });
}

const numero = evento.whatsapp.replace(/\D/g, "");
if (/^[1-9]\d{7,14}$/.test(numero)) {
  const rsvp = $("rsvp");
  const nombre = $("nombre");
  const respuesta = $("respuesta");
  const cantidad = $("cantidad");
  rsvp.hidden = false;
  $("nota").textContent = "Completa tus datos y toca Enviar en WhatsApp para confirmar.";
  function mostrarCantidad() {
    const viene = respuesta.value === "si";
    $("grupo").hidden = !viene;
    cantidad.disabled = !viene;
    cantidad.required = viene;
  }
  mostrarCantidad();
  respuesta.addEventListener("change", mostrarCantidad);
  nombre.addEventListener("input", () => nombre.setCustomValidity(""));
  rsvp.addEventListener("submit", (e) => {
    e.preventDefault();
    const invitado = nombre.value.trim();
    if (!invitado) {
      nombre.setCustomValidity("Escribe tu nombre y apellido.");
      nombre.reportValidity();
      return;
    }
    const n = Number(cantidad.value);
    const asistentes = n === 1 ? "Iré yo." : "Seremos " + n + " personas en total.";
    const mensaje = respuesta.value === "si"
      ? "¡Hola! Soy " + invitado + ". Confirmo mi asistencia al " + titulo + ". " + asistentes
      : "¡Hola! Soy " + invitado + ". Gracias por invitarme al " + titulo + ". Esta vez no podré asistir.";
    window.location.assign("https://wa.me/" + numero + "?text=" + encodeURIComponent(mensaje));
  });
}

(() => {
  const formulario = document.getElementById("confirmacion-whatsapp");
  if (!formulario) return;

  const nombre = formulario.elements.namedItem("nombre");
  const asistencia = formulario.elements.namedItem("asistencia");
  const cantidad = formulario.elements.namedItem("cantidad");
  const grupo = document.getElementById("confirmacion-grupo");
  const estado = document.getElementById("confirmacion-estado");

  function actualizarCantidad() {
    const asistira = asistencia.value === "si";

    grupo.hidden = !asistira;
    cantidad.disabled = !asistira;
    cantidad.required = asistira;
  }

  nombre.addEventListener("input", () => nombre.setCustomValidity(""));
  asistencia.addEventListener("change", actualizarCantidad);
  actualizarCantidad();

  formulario.addEventListener("submit", (evento) => {
    evento.preventDefault();

    const invitado = nombre.value.trim();
    if (!invitado) {
      nombre.setCustomValidity("Escribe tu nombre y apellido.");
      nombre.reportValidity();
      return;
    }

    const telefono = formulario.dataset.telefono.replace(/\D/g, "");
    if (!/^[1-9]\d{6,14}$/.test(telefono)) {
      estado.textContent = "La confirmación por WhatsApp estará disponible pronto.";
      estado.hidden = false;
      return;
    }

    const respuesta = asistencia.value === "si"
      ? `Sí podré asistir. Total de personas, incluyéndome: ${cantidad.value}.`
      : "Esta vez no podré asistir.";

    const mensaje = [
      "¡Hola! Respondo a la invitación al baby shower de Lia Isabel y Mateo Andrés.",
      `Nombre: ${invitado}`,
      respuesta
    ].join("\n");

    window.location.href = `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`;
  });
})();