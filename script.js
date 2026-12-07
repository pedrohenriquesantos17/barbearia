
const form = document.getElementById("bookingForm");
const dateInput = document.getElementById("date");
const timesContainer = document.getElementById("times");
const selectedTime = document.getElementById("selectedTime");
const confirmation = document.getElementById("confirmation");

const availableTimes = [
    "08:00", "09:00", "10:00",
    "11:00", "13:00", "14:00",
    "15:00", "16:00", "17:00",
    "18:00"
];

const today = new Date();

const localToday = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
].join("-");

dateInput.min = localToday;

function getBookings() {
    return JSON.parse(
        localStorage.getItem("barberBookings") || "[]"
    );
}

function updateTimes() {
    const date = dateInput.value;
    const barber = document.getElementById("barber").value;

    selectedTime.value = "";
    timesContainer.innerHTML = "";

    if (!date || !barber) {
        timesContainer.textContent =
            "Escolha primeiro o barbeiro e a data.";
        return;
    }

    if (date < localToday) {
        timesContainer.textContent =
            "Escolha uma data válida.";
        return;
    }

    const bookings = getBookings();

    availableTimes.forEach(time => {

        const occupied = bookings.some(booking =>
            booking.date === date &&
            booking.barber === barber &&
            booking.time === time
        );

        const button = document.createElement("button");

        button.type = "button";
        button.className = "time-btn";
        button.textContent = occupied
            ? time + " (Ocupado)"
            : time;

        button.disabled = occupied;

        button.addEventListener("click", () => {

            document.querySelectorAll(".time-btn")
                .forEach(btn =>
                    btn.classList.remove("selected")
                );

            button.classList.add("selected");
            selectedTime.value = time;
        });

        timesContainer.appendChild(button);
    });
}

dateInput.addEventListener("change", updateTimes);

document.getElementById("barber")
    .addEventListener("change", updateTimes);

form.addEventListener("submit", event => {

    event.preventDefault();

    const name = document.getElementById("name")
        .value.trim();

    const phone = document.getElementById("phone")
        .value.trim();

    const service = document.getElementById("service").value;

    const barber = document.getElementById("barber").value;

    const date = dateInput.value;
    const time = selectedTime.value;

    if (!name || !phone || !service ||
        !barber || !date || !time) {

        alert("Preencha todos os campos.");
        return;
    }

    if (date < localToday) {
        alert("Data inválida.");
        return;
    }

    const bookings = getBookings();

    const occupied = bookings.some(booking =>
        booking.date === date &&
        booking.barber === barber &&
        booking.time === time
    );

    if (occupied) {
        alert("Esse horário já foi reservado!");

        updateTimes();
        return;
    }

    const booking = {
        id: crypto.randomUUID(),
        name,
        phone,
        service,
        barber,
        date,
        time,
        createdAt: new Date().toISOString()
    };

    bookings.push(booking);

    localStorage.setItem(
        "barberBookings",
        JSON.stringify(bookings)
    );

    confirmation.innerHTML = `
        <h3>AGENDAMENTO REGISTRADO!</h3>
        <p>Cliente: ${escapeHTML(name)}</p>
        <p>Serviço: ${escapeHTML(service)}</p>
        <p>Barbeiro: ${escapeHTML(barber)}</p>
        <p>Data: ${date}</p>
        <p>Horário: ${time}</p>
        <p>Reserva salva neste navegador.</p>
    `;

    form.reset();

    selectedTime.value = "";

    timesContainer.textContent =
        "Escolha uma data primeiro.";
});

function escapeHTML(value) {
    return value.replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}
