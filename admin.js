"use strict";

const barberForm = document.getElementById("barberForm");
const barberName = document.getElementById("barberName");
const barberList = document.getElementById("barberList");

const serviceForm = document.getElementById("serviceForm");
const serviceName = document.getElementById("serviceName");
const servicePrice = document.getElementById("servicePrice");
const serviceDuration = document.getElementById("serviceDuration");
const serviceList = document.getElementById("serviceList");

const agendaBarbeiro = document.getElementById("agendaBarbeiro");
const agendaData = document.getElementById("agendaData");
const agendaResultado = document.getElementById("agendaResultado");

async function api(url, options = {}) {
    const response = await fetch(url, {
        ...options,
        headers: { "Content-Type": "application/json", "Accept": "application/json", ...options.headers }
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.erro || "Erro na operação");
    return data;
}

async function carregar() {
    const config = await api("/api/config");

    barberList.innerHTML = "";
    config.barbeiros.forEach(barbeiro => {
        barberList.insertAdjacentHTML("beforeend", `
            <div class="admin-item">
                <span><strong>${barbeiro.nome}</strong></span>
                <button type="button" class="status ${barbeiro.ativo ? "" : "inativo"}" data-action="barber-toggle" data-id="${barbeiro.id}" data-active="${!barbeiro.ativo}">
                    ${barbeiro.ativo ? "Ativo" : "Inativo"}
                </button>
                <button type="button" class="excluir" data-action="barber-delete" data-id="${barbeiro.id}">Excluir</button>
            </div>
        `);
    });

    serviceList.innerHTML = "";
    config.servicos.forEach(servico => {
        serviceList.insertAdjacentHTML("beforeend", `
            <div class="admin-item">
                <span><strong>${servico.nome}</strong><br>R$ ${Number(servico.preco).toFixed(2)} · ${servico.duracao} min</span>
                <button type="button" class="status ${servico.ativo ? "" : "inativo"}" data-action="service-toggle" data-id="${servico.id}" data-active="${!servico.ativo}">
                    ${servico.ativo ? "Ativo" : "Inativo"}
                </button>
                <button type="button" class="excluir" data-action="service-delete" data-id="${servico.id}">Excluir</button>
            </div>
        `);
    });

    agendaBarbeiro.innerHTML = '<option value="">Todos os barbeiros</option>';
    config.barbeiros.filter(b => b.ativo).forEach(barbeiro => {
        agendaBarbeiro.insertAdjacentHTML("beforeend", `<option value="${barbeiro.nome}">${barbeiro.nome}</option>`);
    });

    carregarAgenda();
}

function obterDataLocal() {
    const agora = new Date();
    const ano = agora.getFullYear();
    const mes = String(agora.getMonth() + 1).padStart(2, "0");
    const dia = String(agora.getDate()).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
}

agendaData.min = obterDataLocal();
agendaData.value = obterDataLocal();

async function carregarAgenda() {
    const data = agendaData.value;
    const barbeiro = agendaBarbeiro.value;

    if (!data) {
        agendaResultado.textContent = "Selecione uma data.";
        return;
    }

    agendaResultado.textContent = "Consultando agenda...";

    try {
        const reservas = await api("/api/bookings");
        const filtradas = reservas
            .filter(reserva => reserva.data === data)
            .filter(reserva => !barbeiro || reserva.barbeiro === barbeiro)
            .sort((a, b) => a.hora.localeCompare(b.hora));

        agendaResultado.innerHTML = "";

        if (filtradas.length === 0) {
            agendaResultado.textContent = "Nenhum agendamento encontrado para esta data.";
            return;
        }

        filtradas.forEach(reserva => {
            agendaResultado.insertAdjacentHTML("beforeend", `
                <article class="agenda-item">
                    <div>
                        <strong>${reserva.hora}</strong>
                        <span>${reserva.nome}</span>
                    </div>
                    <div>
                        <span>${reserva.servico}</span>
                        <span>${reserva.barbeiro || "Barbeiro não definido — reserva antiga"}</span>
                        <span>${reserva.telefone}</span>
                    </div>
                    <button type="button" class="agenda-cancelar" data-action="booking-delete" data-id="${reserva.id}">
                        CANCELAR
                    </button>
                </article>
            `);
        });
    } catch (erro) {
        agendaResultado.textContent = erro.message;
    }
}

function alterarDia(dias) {
    const data = new Date(`${agendaData.value || obterDataLocal()}T12:00:00`);
    data.setDate(data.getDate() + dias);
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, "0");
    const dia = String(data.getDate()).padStart(2, "0");
    agendaData.value = `${ano}-${mes}-${dia}`;
    carregarAgenda();
}

barberForm.addEventListener("submit", async event => {
    event.preventDefault();
    await api("/api/config/barbers", { method: "POST", body: JSON.stringify({ nome: barberName.value }) });
    barberName.value = "";
    carregar();
});

serviceForm.addEventListener("submit", async event => {
    event.preventDefault();
    await api("/api/config/services", {
        method: "POST",
        body: JSON.stringify({
            nome: serviceName.value,
            preco: Number(servicePrice.value),
            duracao: Number(serviceDuration.value)
        })
    });
    serviceForm.reset();
    serviceDuration.value = 30;
    carregar();
});

document.addEventListener("click", async event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const id = button.dataset.id;
    const action = button.dataset.action;

    if (action.endsWith("-delete") && !confirm("Deseja excluir este item?")) return;

    try {
        if (action === "barber-toggle") {
            await api(`/api/config/barbers/${id}`, { method: "PUT", body: JSON.stringify({ ativo: button.dataset.active === "true" }) });
        } else if (action === "barber-delete") {
            await api(`/api/config/barbers/${id}`, { method: "DELETE" });
        } else if (action === "service-toggle") {
            await api(`/api/config/services/${id}`, { method: "PUT", body: JSON.stringify({ ativo: button.dataset.active === "true" }) });
        } else if (action === "service-delete") {
            await api(`/api/config/services/${id}`, { method: "DELETE" });
        } else if (action === "booking-delete") {
            await api(`/api/bookings/${id}`, { method: "DELETE" });
        }
        carregar();
    } catch (erro) {
        alert(erro.message);
    }
});

agendaBarbeiro.addEventListener("change", carregarAgenda);
agendaData.addEventListener("change", carregarAgenda);
document.getElementById("agendaAnterior").addEventListener("click", () => alterarDia(-1));
document.getElementById("agendaHoje").addEventListener("click", () => {
    agendaData.value = obterDataLocal();
    carregarAgenda();
});
document.getElementById("agendaProximo").addEventListener("click", () => alterarDia(1));

carregar();
