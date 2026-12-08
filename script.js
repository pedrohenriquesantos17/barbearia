"use strict";

// ========================================
// BLACK GOLD BARBER
// SISTEMA DE AGENDAMENTO
// ========================================

const form = document.getElementById("bookingForm");
const dateInput = document.getElementById("date");
const barberInput = document.getElementById("barber");
const serviceInput = document.getElementById("service");

const timesContainer = document.getElementById("times");
const selectedTime = document.getElementById("selectedTime");
const confirmation = document.getElementById("confirmation");

const submitButton = form.querySelector(
    'button[type="submit"]'
);

let enviando = false;
let consultaAtual = 0;

// ========================================
// DATA LOCAL
// ========================================

function obterDataLocal() {
    const agora = new Date();

    const ano = agora.getFullYear();
    const mes = String(agora.getMonth() + 1).padStart(2, "0");
    const dia = String(agora.getDate()).padStart(2, "0");

    return `${ano}-${mes}-${dia}`;
}

dateInput.min = obterDataLocal();

// ========================================
// MENSAGENS
// ========================================

function mostrarMensagem(elemento, mensagem, tipo = "") {
    elemento.textContent = mensagem;
    elemento.dataset.tipo = tipo;
}

function limparConfirmacao() {
    confirmation.textContent = "";
    confirmation.dataset.tipo = "";
}

// ========================================
// CONTROLE DE HORÁRIOS
// ========================================

function limparSelecao() {
    selectedTime.value = "";

    document.querySelectorAll(".time-btn").forEach(botao => {
        botao.classList.remove("selected");
        botao.setAttribute("aria-pressed", "false");
    });
}

function selecionarHorario(botao, horario) {
    limparSelecao();

    selectedTime.value = horario;

    botao.classList.add("selected");
    botao.setAttribute("aria-pressed", "true");
}

// ========================================
// CONSULTAR DISPONIBILIDADE
// ========================================

async function carregarHorarios() {
    const identificador = ++consultaAtual;

    limparSelecao();
    limparConfirmacao();

    const data = dateInput.value;
    const barbeiro = barberInput.value;

    timesContainer.innerHTML = "";

    if (!data || !barbeiro) {
        mostrarMensagem(
            timesContainer,
            "Escolha um barbeiro e uma data."
        );
        return;
    }

    if (data < obterDataLocal()) {
        mostrarMensagem(
            timesContainer,
            "Não é possível escolher uma data passada.",
            "erro"
        );
        return;
    }

    mostrarMensagem(
        timesContainer,
        "Consultando horários disponíveis..."
    );

    try {
        const parametros = new URLSearchParams({
            data,
            barbeiro
        });

        const resposta = await fetch(
            `/api/availability?${parametros}`,
            {
                headers: {
                    "Accept": "application/json"
                }
            }
        );

        const resultado = await resposta.json();

        if (identificador !== consultaAtual) return;

        if (!resposta.ok) {
            throw new Error(
                resultado.erro || "Erro ao consultar horários."
            );
        }

        timesContainer.innerHTML = "";

        if (!Array.isArray(resultado.horarios)) {
            throw new Error("Resposta inválida do servidor.");
        }

        if (resultado.horarios.length === 0) {
            mostrarMensagem(
                timesContainer,
                "Todos os horários estão ocupados nesta data."
            );
            return;
        }

        resultado.horarios.forEach(horario => {
            const botao = document.createElement("button");

            botao.type = "button";
            botao.className = "time-btn";
            botao.textContent = horario;

            botao.setAttribute("aria-pressed", "false");

            botao.addEventListener("click", () => {
                selecionarHorario(botao, horario);
                limparConfirmacao();
            });

            timesContainer.appendChild(botao);
        });

    } catch (erro) {
        if (identificador !== consultaAtual) return;

        console.error("Erro na consulta:", erro);

        mostrarMensagem(
            timesContainer,
            "Não foi possível consultar os horários. Tente novamente.",
            "erro"
        );
    }
}

// ========================================
// VALIDAR FORMULÁRIO
// ========================================

function validarDados(dados) {
    if (
        !dados.nome ||
        !dados.telefone ||
        !dados.servico ||
        !dados.barbeiro ||
        !dados.data ||
        !dados.horario
    ) {
        return "Preencha todos os campos e escolha um horário.";
    }

    if (dados.nome.length > 100) {
        return "O nome deve ter até 100 caracteres.";
    }

    if (dados.telefone.length > 30) {
        return "Confira o número de WhatsApp.";
    }

    if (dados.data < obterDataLocal()) {
        return "Escolha uma data válida.";
    }

    return null;
}

// ========================================
// ENVIAR AGENDAMENTO
// ========================================

form.addEventListener("submit", async event => {
    event.preventDefault();

    if (enviando) return;

    const dados = {
        nome: document.getElementById("name").value.trim(),
        telefone: document.getElementById("phone").value.trim(),
        servico: serviceInput.value,
        barbeiro: barberInput.value,
        data: dateInput.value,
        horario: selectedTime.value
    };

    const erroValidacao = validarDados(dados);

    if (erroValidacao) {
        alert(erroValidacao);
        return;
    }

    enviando = true;

    submitButton.disabled = true;
    submitButton.textContent = "PROCESSANDO AGENDAMENTO...";

    try {
        const resposta = await fetch("/api/bookings", {
            method: "POST",

            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },

            body: JSON.stringify(dados)
        });

        const resultado = await resposta.json();

        if (resposta.status === 409) {
            mostrarMensagem(
                confirmation,
                "Este horário acabou de ser reservado por outra pessoa. Escolha outro.",
                "erro"
            );

            await carregarHorarios();
            return;
        }

        if (!resposta.ok) {
            throw new Error(
                resultado.erro || "Não foi possível realizar a reserva."
            );
        }

        // Confirmação do servidor
        mostrarMensagem(
            confirmation,
            `AGENDAMENTO CONFIRMADO!

Cliente: ${dados.nome}
Serviço: ${dados.servico}
Barbeiro: ${dados.barbeiro}
Data: ${dados.data}
Horário: ${dados.horario}

Sua reserva foi registrada com sucesso.`,
            "sucesso"
        );

        form.reset();

        selectedTime.value = "";

        timesContainer.textContent =
            "Escolha uma data e um barbeiro.";

        confirmation.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

    } catch (erro) {
        console.error("Erro no agendamento:", erro);

        mostrarMensagem(
            confirmation,
            erro.message || "Erro de conexão. Tente novamente.",
            "erro"
        );

    } finally {
        enviando = false;

        submitButton.disabled = false;

        submitButton.textContent =
            "CONFIRMAR AGENDAMENTO →";
    }
});

// ========================================
// ATUALIZAÇÃO AUTOMÁTICA DOS HORÁRIOS
// ========================================

dateInput.addEventListener("change", carregarHorarios);
barberInput.addEventListener("change", carregarHorarios);
serviceInput.addEventListener("change", limparConfirmacao);

// ========================================
// INICIALIZAÇÃO
// ========================================

mostrarMensagem(
    timesContainer,
    "Escolha um barbeiro e uma data para consultar os horários."
);

async function carregarOpcoes() {
    try {
        const [respostaBarbeiros, respostaServicos] = await Promise.all([
            fetch("/api/barbers", { headers: { "Accept": "application/json" } }),
            fetch("/api/services", { headers: { "Accept": "application/json" } })
        ]);

        const barbeiros = await respostaBarbeiros.json();
        const servicos = await respostaServicos.json();

        barberInput.innerHTML = '<option value="">Selecione um barbeiro</option>';
        barbeiros.forEach(barbeiro => {
            barberInput.insertAdjacentHTML("beforeend", `<option value="${barbeiro.nome}">${barbeiro.nome}</option>`);
        });

        const agendaBarbeiroAtual = document.getElementById("agendaBarbeiro");
        if (agendaBarbeiroAtual) {
            agendaBarbeiroAtual.innerHTML = '<option value="">Todos os barbeiros</option>';
            barbeiros.forEach(barbeiro => {
                agendaBarbeiroAtual.insertAdjacentHTML("beforeend", `<option value="${barbeiro.nome}">${barbeiro.nome}</option>`);
            });
        }

        serviceInput.innerHTML = '<option value="">Selecione um serviço</option>';
        servicos.forEach(servico => {
            serviceInput.insertAdjacentHTML("beforeend", `<option value="${servico.nome}">${servico.nome} - R$ ${Number(servico.preco).toFixed(2)}</option>`);
        });
    } catch (erro) {
        console.error("Erro ao carregar opções:", erro);
    }
}

async function inicializar() {
    await carregarOpcoes();
    if (dateInput.value && barberInput.value) carregarHorarios();
}

inicializar();
