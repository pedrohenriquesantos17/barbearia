

const form = document.getElementById("formAgendamento");

let corteSelecionado = "";
let valorSelecionado = 0;

// Selecionar cortes
document.querySelectorAll(".escolher").forEach(botao => {
    botao.addEventListener("click", () => {
        corteSelecionado = botao.dataset.nome;
        valorSelecionado = Number(botao.dataset.preco);

        document.getElementById("corteEscolhido").value =
            corteSelecionado;

        document.getElementById("resumoCorte").textContent =
            "Corte selecionado: " + corteSelecionado;

        document.getElementById("preco").textContent =
            "Total: " + formatarPreco(valorSelecionado);

        document.getElementById("mensagem").textContent = "";

        document.getElementById("agendamento").scrollIntoView({
            behavior: "smooth"
        });
    });
});

function formatarPreco(valor) {
    return valor.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL"
    });
}

// Impedir datas anteriores a hoje
const campoData = document.getElementById("data");

function dataLocal() {
    const hoje = new Date();
    const ano = hoje.getFullYear();
    const mes = String(hoje.getMonth() + 1).padStart(2, "0");
    const dia = String(hoje.getDate()).padStart(2, "0");

    return `${ano}-${mes}-${dia}`;
}

campoData.min = dataLocal();

// Máscara simples de telefone
document.getElementById("telefone").addEventListener("input", event => {
    let numero = event.target.value.replace(/\D/g, "").slice(0, 11);

    if (numero.length > 10) {
        numero = numero.replace(
            /^(\d{2})(\d{5})(\d{4})$/,
            "($1) $2-$3"
        );
    } else if (numero.length > 6) {
        numero = numero.replace(
            /^(\d{2})(\d{4})(\d{0,4})$/,
            "($1) $2-$3"
        );
    } else if (numero.length > 2) {
        numero = numero.replace(
            /^(\d{2})(\d*)$/,
            "($1) $2"
        );
    }

    event.target.value = numero;
});

// Enviar agendamento
form.addEventListener("submit", event => {
    event.preventDefault();

    const nome = document.getElementById("nome").value.trim();
    const telefone = document.getElementById("telefone").value.trim();
    const data = campoData.value;
    const horario = document.getElementById("horario").value;

    const mensagem = document.getElementById("mensagem");

    if (!corteSelecionado || valorSelecionado <= 0) {
        mensagem.textContent = "Selecione um corte primeiro!";
        return;
    }

    if (!nome || telefone.replace(/\D/g, "").length < 10 ||
        !data || !horario) {
        mensagem.textContent =
            "Confira seus dados e preencha todos os campos corretamente.";
        return;
    }

    if (data < dataLocal()) {
        mensagem.textContent =
            "Escolha uma data válida.";
        return;
    }

    const pedido = {
        nome,
        telefone,
        corte: corteSelecionado,
        preco: valorSelecionado,
        data,
        horario
    };

    try {
        localStorage.setItem(
            "agendamento",
            JSON.stringify(pedido)
        );
    } catch (erro) {
        mensagem.textContent =
            "Não foi possível salvar o agendamento neste navegador.";
        return;
    }

    // TROQUE PELO WHATSAPP REAL DA BARBEARIA
    const numeroBarbearia = "5541999999999";

    const dataFormatada = data.split("-").reverse().join("/");

    const texto =
        `Olá! Quero agendar na Barbearia Elite.%0A%0A` +
        `Nome: ${nome}%0A` +
        `Telefone: ${telefone}%0A` +
        `Corte: ${corteSelecionado}%0A` +
        `Preço: ${formatarPreco(valorSelecionado)}%0A` +
        `Data: ${dataFormatada}%0A` +
        `Horário: ${horario}`;

    const urlWhatsApp =
        `https://wa.me/${numeroBarbearia}?text=${texto}`;

    // Abre o WhatsApp e direciona para a confirmação
    window.open(urlWhatsApp, "_blank", "noopener,noreferrer");

    window.location.href = "confirmacao.html";
});
