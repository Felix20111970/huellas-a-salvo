// ==========================================================================
// 1. CONFIGURACIÓN DEL MAPA INTERACTIVO (LEAFLET)
// ==========================================================================
// Coordenadas iniciales por defecto (Bogotá, Colombia como punto de partida neutro)
const centroLat = 4.60971;
const centroLng = -74.08175;

// Dibujamos el mapa en la pantalla dentro de la caja '#map'
const map = L.map('map').setView([centroLat, centroLng], 12);

// Aplicamos el diseño gráfico de las calles usando mapas libres de OpenStreetMap
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; Colaboradores de OpenStreetMap'
}).addTo(map);

// Creamos el pin rojo que el usuario puede arrastrar con el mouse
let marcador = L.marker([centroLat, centroLng], { draggable: true }).addTo(map);

// Si el usuario arrastra el pin manualmente, actualizamos las coordenadas
marcador.on('dragend', function () {
    const posicion = marcador.getLatLng();
    actualizarCoordenadasFormulario(posicion.lat, posicion.lng);
});

// Si el usuario hace clic directo sobre cualquier calle del mapa, movemos el pin allá
map.on('click', function (evento) {
    marcador.setLatLng(evento.latlng);
    actualizarCoordenadasFormulario(evento.latlng.lat, evento.latlng.lng);
});

// Función interna para escribir las coordenadas en el formulario oculto y mostrar texto informativo
function actualizarCoordenadasFormulario(lat, lng) {
    document.getElementById('form-lat').value = lat;
    document.getElementById('form-lng').value = lng;
    document.getElementById('geo-status').innerText = `📍 Ubicación marcada con precisión: Latitud ${lat.toFixed(5)}, Longitud ${lng.toFixed(5)}`;
}

// Inicializamos el formulario con los datos de partida
actualizarCoordenadasFormulario(centroLat, centroLng);


// ==========================================================================
// 2. ACTIVACIÓN DEL GPS DEL TELÉFONO O COMPUTADORA
// ==========================================================================
document.getElementById('btn-obtener-ubicacion').addEventListener('click', () => {
    const estadoTexto = document.getElementById('geo-status');
    
    if (!navigator.geolocation) {
        alert("Tu dispositivo o navegador no permite usar GPS.");
        return;
    }

    estadoTexto.innerText = "🔍 Buscando satélites GPS... Por favor permite el acceso en la ventana emergente.";

    // Solicitamos permiso al navegador para leer el chip GPS del dispositivo
    navigator.geolocation.getCurrentPosition(
        (posicion) => {
            const miLat = posicion.coords.latitude;
            const miLng = posicion.coords.longitude;

            // Movemos el mapa y el pin rojo exactamente a donde está parada la persona
            map.setView([miLat, miLng], 15);
            marcador.setLatLng([miLat, miLng]);
            actualizarCoordenadasFormulario(miLat, miLng);
        },
        (error) => {
            estadoTexto.innerText = "⚠️ No pudimos obtener tu GPS. Elige tu dirección tocando el mapa manualmente.";
            console.log(error);
        },
        { enableHighAccuracy: true } // Forzamos la máxima precisión posible del satélite
    );
});


// ==========================================================================
// 3. BASE DE DATOS LOCAL SIMULADA (Mascotas de prueba)
// ==========================================================================
const mascotasFalsasIniciales = [
    {
        nombre: "Toby (Golden Retriever)",
        estado: "perdido",
        tipo: "perro",
        desc: "Se asustó con la pirotecnia. Lleva collar azul sin placa. Es muy manso pero corre si intentas atraparlo bruscamente.",
        fecha: "2026-06-24",
        hora: "19:45",
        lat: 4.6212,
        lng: -74.0741,
        foto: "https://unsplash.com"
    },
    {
        nombre: "Gatito Gris Abandonado",
        estado: "avistado",
        tipo: "gato",
        desc: "Lleva dos días rondando los basureros del parque. Parece limpio pero tiene miedo. Se esconde debajo de autos grises.",
        fecha: "2026-06-26",
        hora: "08:20",
        lat: 4.6051,
        lng: -74.0912,
        foto: "https://unsplash.com"
    },
    {
        nombre: "Luna (Cachorra Mestiza)",
        estado: "adopcion",
        tipo: "perro",
        desc: "Rescatada de una alcantarilla. Ya está desparasitada, tiene 3 meses de edad, es juguetona y busca una familia responsable.",
        fecha: "2026-06-15",
        hora: "12:00",
        lat: 4.6120,
        lng: -74.0610,
        foto: "https://unsplash.com"
    }
];

// Si el navegador nunca ha abierto esta web, le inyectamos los animales de prueba
if (!localStorage.getItem('baseDatosMascotas')) {
    localStorage.setItem('baseDatosMascotas', JSON.stringify(mascotasFalsasIniciales));
}


// ==========================================================================
// 4. MOTOR DE RENDERIZADO Y FILTRADO DE BÚSQUEDA
// ==========================================================================
function cargarMascotasEnPantalla() {
    const contenedor = document.getElementById('casos-container');
    contenedor.innerHTML = ""; // Limpiamos la pantalla anterior
    
    // Traemos todos los reportes guardados en la memoria local
    const todosLosReportes = JSON.parse(localStorage.getItem('baseDatosMascotas'));

    // Capturamos los valores que el usuario tiene seleccionados en los filtros de arriba
    const filtroTipo = document.getElementById('filtro-tipo').value;
    const filtroEstado = document.getElementById('filtro-estado').value;
    const filtroTexto = document.getElementById('filtro-texto').value.toLowerCase().trim();

    // Filtramos la lista de animales según lo que el usuario está buscando
    const reportesFiltrados = todosLosReportes.filter(mascota => {
        const coincideTipo = (filtroTipo === 'todos' || mascota.tipo === filtroTipo);
        const coincideEstado = (filtroEstado === 'todos' || mascota.estado === filtroEstado);
        const coincideTexto = (mascota.nombre.toLowerCase().includes(filtroTexto) || mascota.desc.toLowerCase().includes(filtroTexto));
        
        return coincideTipo && coincideEstado && coincideTexto;
    });

    // Si la búsqueda no arroja ningún animal, mostramos un mensaje de alerta suave
    if (reportesFiltrados.length === 0) {
        contenedor.innerHTML = `<div class="no-results">🔍 No encontramos ninguna mascota que coincida con tus filtros de búsqueda. Intenta con otra palabra.</div>`;
        return;
    }

    // Dibujamos las tarjetas una por una con la información real
    reportesFiltrados.forEach(mascota => {
        // Personalizamos las tarjetas dependiendo del estado del animal
        let insigniaClase = 'badge-lost';
        let insigniaTexto = 'Perdido';
        let botonClase = 'btn-contact';
        let botonTexto = '📞 Contactar Familia';

        if (mascota.estado === 'avistado') {
            insigniaClase = 'badge-street';
            insigniaTexto = 'Callejero / Avistado';
            botonClase = 'btn-contact btn-alert';
            botonTexto = '🚨 Ir al Rescate';
        } else if (mascota.estado === 'adopcion') {
            insigniaClase = 'badge-adopt';
            insigniaTexto = 'En Adopción';
            botonClase = 'btn-contact btn-adopt-action';
            botonTexto = '🏡 Solicitar Adopción';
        }

        // Estructura HTML de la tarjeta individual
        const estructuraTarjeta = `
            <article class="card">
                <div class="badge ${insigniaClase}">${insigniaTexto}</div>
                <img src="${mascota.foto}" alt="${mascota.nombre}">
                <div class="card-content">
                    <h3>${mascota.nombre}</h3>
                    <p class="desc">${mascota.desc}</p>
                    <div class="meta-info">
                        <span>📍 <strong>GPS:</strong> ${mascota.lat.toFixed(4)}, ${mascota.lng.toFixed(4)}</span>
                        <span>📅 <strong>Fecha:</strong> ${mascota.fecha}</span>
                        <span>🕒 <strong>Hora:</strong> ${mascota.hora}</span>
                    </div>
                    <!-- Generamos un botón que abre el GPS de Google Maps directamente hacia esa coordenada -->
                    <a href="https://google.com{mascota.lat},${mascota.lng}" target="_blank" class="${botonClase}">
                        📍 Ver Mapa en Google o ${botonTexto}
                    </a>
                </div>
            </article>
        `;
        contenedor.insertAdjacentHTML('beforeend', estructuraTarjeta);
    });
}

// Escuchamos cuando el usuario cambia las opciones de búsqueda para actualizar la pantalla al instante
document.getElementById('filtro-tipo').addEventListener('change', cargarMascotasEnPantalla);
document.getElementById('filtro-estado').addEventListener('change', cargarMascotasEnPantalla);
document.getElementById('filtro-texto').addEventListener('input', cargarMascotasEnPantalla);

// Botón para resetear todos los buscadores a su estado original
document.getElementById('btn-limpiar-filtros').addEventListener('click', () => {
    document.getElementById('filtro-tipo').value = 'todos';
    document.getElementById('filtro-estado').value = 'todos';
    document.getElementById('filtro-texto').value = '';
    cargarMascotasEnPantalla();
});


// ==========================================================================
// 5. CAPTURA Y GUARDADO DE NUEVOS ANIMALES DESDE EL FORMULARIO
// ==========================================================================
document.getElementById('report-form').addEventListener('submit', function(evento) {
    evento.preventDefault(); // Evitamos que la página se reinicie bruscamente al enviar

