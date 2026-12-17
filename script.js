const evento = {
  inicio: "2027-01-09T16:00:00-06:00",
  lugar: "Wesmere Country Club",
  titulo: "Baby shower de Lia Isabel y Mateo Andres"
};

const porId = (id) => document.getElementById(id);

function prepararMusica() {
  const musica = porId("musica-invitacion");
  if (!musica) return;

  musica.volume = 0.01;

  function iniciarMusica() {
    musica.play()
      .then(() => {
        document.removeEventListener("click", iniciarMusica, true);
      })
      .catch((error) => {
        if (error.name === "NotAllowedError") return;
        console.warn("No se pudo reproducir loney.wav:", error);
      });
  }

  document.addEventListener("click", iniciarMusica, true);
  iniciarMusica();
}

function prepararPortada() {
  const portada = porId("inicio");
  const escena = porId("escena");
  const boton = porId("movimiento");

  if (!portada || !escena) return;

  const reducir = window.matchMedia("(prefers-reduced-motion: reduce)");
  let pausado = false;

  function centrar() {
    escena.style.setProperty("--x", "0");
    escena.style.setProperty("--y", "0");
  }

  function ajustarMovimiento() {
    portada.classList.toggle("pausada", pausado || reducir.matches);

    if (boton) {
      boton.hidden = reducir.matches;
      boton.textContent = pausado
        ? "Reanudar movimiento"
        : "Pausar movimiento";
    }

    if (pausado || reducir.matches) centrar();
  }

  ajustarMovimiento();
  reducir.addEventListener("change", ajustarMovimiento);

  boton?.addEventListener("click", () => {
    pausado = !pausado;
    ajustarMovimiento();
  });

  escena.addEventListener("pointermove", (puntero) => {
    if (pausado || reducir.matches || puntero.pointerType === "touch") return;

    const rect = escena.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const normalizar = (valor) => Math.max(-1, Math.min(1, valor * 2 - 1));
    const x = normalizar((puntero.clientX - rect.left) / rect.width);
    const y = normalizar((puntero.clientY - rect.top) / rect.height);

    escena.style.setProperty("--x", x.toFixed(3));
    escena.style.setProperty("--y", y.toFixed(3));
  });

  escena.addEventListener("pointerleave", centrar);
  escena.addEventListener("pointercancel", centrar);
}

function prepararFecha() {
  const inicio = new Date(evento.inicio);
  if (!Number.isFinite(inicio.getTime())) return;

  const cuenta = porId("cuenta");
  const calendario = porId("calendario");

  if (cuenta) {
    let temporizador;

    function actualizarCuenta() {
      const segundos = Math.max(0, Math.ceil((inicio - Date.now()) / 1000));
      cuenta.hidden = segundos === 0;

      const valores = {
        dias: Math.floor(segundos / 86400),
        horas: Math.floor(segundos / 3600) % 24,
        minutos: Math.floor(segundos / 60) % 60,
        segundos: segundos % 60
      };

      for (const [id, valor] of Object.entries(valores)) {
        const campo = porId(id);
        if (campo) campo.textContent = String(valor).padStart(2, "0");
      }

      if (segundos === 0) window.clearInterval(temporizador);
      return segundos > 0;
    }

    if (actualizarCuenta()) {
      temporizador = window.setInterval(actualizarCuenta, 1000);
    }
  }

  if (calendario) {
    calendario.hidden = false;

    calendario.addEventListener("click", () => {
      const fechaICS = (fecha) => fecha.toISOString().replace(/[-:]|\.\d{3}/g, "");

      const textoICS = (texto) => texto
        .replace(/\\/g, "\\\\")
        .replace(/\r\n|\r|\n/g, "\\n")
        .replace(/[,;]/g, "\\$&");

      const contenido = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//FR Creative Studio//Invitacion//ES",
        "BEGIN:VEVENT",
        `UID:lia-mateo-${inicio.getTime()}@frcreative.local`,
        `DTSTAMP:${fechaICS(new Date())}`,
        `DTSTART:${fechaICS(inicio)}`,
        `SUMMARY:${textoICS(evento.titulo)}`,
        `LOCATION:${textoICS(evento.lugar)}`,
        "END:VEVENT",
        "END:VCALENDAR",
        ""
      ].join("\r\n");

      const archivo = new Blob([contenido], {
        type: "text/calendar;charset=utf-8"
      });

      const url = URL.createObjectURL(archivo);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = "baby-shower-lia-y-mateo.ics";

      document.body.append(enlace);
      enlace.click();
      enlace.remove();

      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    });
  }
}

function prepararWhatsApp() {
  const formulario = porId("confirmacion-whatsapp");
  if (!formulario) return;

  const nombre = formulario.elements.namedItem("nombre");
  const asistencia = formulario.elements.namedItem("asistencia");
  const cantidad = formulario.elements.namedItem("cantidad");
  const grupo = porId("confirmacion-grupo");
  const estado = porId("confirmacion-estado");

  function actualizarCantidad() {
    const asistira = asistencia.value === "si";
    grupo.hidden = !asistira;
    cantidad.disabled = !asistira;
    cantidad.required = asistira;
  }

  nombre.addEventListener("input", () => nombre.setCustomValidity(""));
  asistencia.addEventListener("change", actualizarCantidad);
  actualizarCantidad();

  formulario.addEventListener("submit", (envio) => {
    envio.preventDefault();

    const invitado = nombre.value.trim();

    if (!invitado) {
      nombre.setCustomValidity("Escribe tu nombre y apellido.");
      nombre.reportValidity();
      return;
    }

    const telefono = (formulario.dataset.telefono || "").replace(/\D/g, "");

    if (!/^[1-9]\d{7,14}$/.test(telefono)) {
      estado.textContent = "El número de WhatsApp todavía no está configurado.";
      estado.hidden = false;
      return;
    }

    estado.hidden = true;

    const respuesta = asistencia.value === "si"
      ? `Sí podré asistir. Total de personas, incluyéndome: ${cantidad.value}.`
      : "Esta vez no podré asistir.";

    const mensaje = [
      `¡Hola! Respondo a la invitación al ${evento.titulo}.`,
      `Nombre: ${invitado}`,
      respuesta,
      "🩷💙"
    ].join("\n");

    window.location.assign(
      `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`
    );
  });
}

prepararMusica();
prepararWhatsApp();
prepararPortada();
prepararFecha();