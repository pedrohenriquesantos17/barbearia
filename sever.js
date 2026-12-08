"use strict";
const express = require("express");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = 3000;
const DB_FILE = path.join(__dirname, "dados.json");
const CONFIG_FILE = path.join(__dirname, "config.json");

app.use(express.json());
app.use(express.static(__dirname));

function carregarConfig() {
  try {
    if (!fs.existsSync(CONFIG_FILE)) return { barbeiros: [], servicos: [] };
    return JSON.parse(fs.readFileSync(CONFIG_FILE, "utf8"));
  } catch { return { barbeiros: [], servicos: [] }; }
}

function salvarConfig(dados) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(dados, null, 2));
}

let config = carregarConfig();

// Carrega / salva JSON no lugar do SQLite
function carregar() {
  try {
    if (!fs.existsSync(DB_FILE)) return [];
    return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
  } catch { return []; }
}
function salvar(dados) {
  fs.writeFileSync(DB_FILE, JSON.stringify(dados, null, 2));
}
let bookings = carregar();
let proximoId = bookings.length ? Math.max(...bookings.map(b => b.id)) + 1 : 1;

function normalizarData(s) { return String(s || "").slice(0, 10); }
function horaParaMin(h) {
  const [a, b] = String(h).split(":").map(Number);
  return a * 60 + b;
}
function validarData(data) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return false;
  const d = new Date(data + "T00:00:00");
  return !isNaN(d) && d.toISOString().slice(0,10) === data;
}

app.get("/api/services", (req, res) => {
  res.json(config.servicos.filter(s => s.ativo));
});

app.get("/api/barbers", (req, res) => {
  res.json(config.barbeiros.filter(b => b.ativo));
});

app.get("/api/config", (req, res) => res.json(config));

app.post("/api/config/barbers", (req, res) => {
  const nome = String(req.body?.nome || "").trim();
  if (nome.length < 2) return res.status(400).json({ erro: "Nome do barbeiro inválido" });
  const novo = {
    id: config.barbeiros.length ? Math.max(...config.barbeiros.map(b => b.id)) + 1 : 1,
    nome,
    ativo: req.body?.ativo !== false
  };
  config.barbeiros.push(novo);
  salvarConfig(config);
  res.status(201).json(novo);
});

app.put("/api/config/barbers/:id", (req, res) => {
  const barbeiro = config.barbeiros.find(b => b.id === Number(req.params.id));
  if (!barbeiro) return res.status(404).json({ erro: "Barbeiro não encontrado" });
  if (req.body?.nome?.trim()) barbeiro.nome = req.body.nome.trim();
  if (typeof req.body?.ativo === "boolean") barbeiro.ativo = req.body.ativo;
  salvarConfig(config);
  res.json(barbeiro);
});

app.delete("/api/config/barbers/:id", (req, res) => {
  config.barbeiros = config.barbeiros.filter(b => b.id !== Number(req.params.id));
  salvarConfig(config);
  res.json({ ok: true });
});

app.post("/api/config/services", (req, res) => {
  const nome = String(req.body?.nome || "").trim();
  const preco = Number(req.body?.preco);
  const duracao = Number(req.body?.duracao || 30);
  if (nome.length < 2 || preco < 0) return res.status(400).json({ erro: "Dados do serviço inválidos" });
  const novo = {
    id: config.servicos.length ? Math.max(...config.servicos.map(s => s.id)) + 1 : 1,
    nome,
    preco,
    duracao,
    ativo: req.body?.ativo !== false
  };
  config.servicos.push(novo);
  salvarConfig(config);
  res.status(201).json(novo);
});

app.put("/api/config/services/:id", (req, res) => {
  const servico = config.servicos.find(s => s.id === Number(req.params.id));
  if (!servico) return res.status(404).json({ erro: "Serviço não encontrado" });
  if (req.body?.nome?.trim()) servico.nome = req.body.nome.trim();
  if (req.body?.preco !== undefined) servico.preco = Number(req.body.preco);
  if (req.body?.duracao !== undefined) servico.duracao = Number(req.body.duracao);
  if (typeof req.body?.ativo === "boolean") servico.ativo = req.body.ativo;
  salvarConfig(config);
  res.json(servico);
});

app.delete("/api/config/services/:id", (req, res) => {
  config.servicos = config.servicos.filter(s => s.id !== Number(req.params.id));
  salvarConfig(config);
  res.json({ ok: true });
});

app.get("/api/bookings", (req, res) => {
  const lista = [...bookings].sort((a,b) => (a.data + a.hora).localeCompare(b.data + b.hora));
  res.json(lista);
});

app.get("/api/availability", (req, res) => {
  const data = normalizarData(req.query.data || req.query.date);
  if (!validarData(data)) return res.status(400).json({ erro: "Data inválida" });
  const horarios = ["09:00","09:30","10:00","10:30","11:00","11:30","13:00","13:30","14:00","14:30","15:00","15:30","16:00","16:30","17:00","17:30","18:00"];
  const barbeiro = req.query.barbeiro || "";
  const ocupados = bookings
    .filter(b => b.data === data)
    .filter(b => !barbeiro || b.barbeiro === barbeiro)
    .map(b => b.hora);
  const agora = new Date();
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");
  const hoje = `${ano}-${mes}-${dia}`;
  const minutosAgora = agora.getHours() * 60 + agora.getMinutes();
  const livres = horarios.filter(h =>
    !ocupados.includes(h) && (data !== hoje || horaParaMin(h) > minutosAgora)
  );
  res.json({ data, disponiveis: livres, ocupados, horarios: livres });
});

app.post("/api/bookings", (req, res) => {
  const body = req.body || {};
  const nome = body.nome;
  const telefone = body.telefone;
  const servico_id = body.servico_id;
  const servico_nome = body.servico;
  const data = body.data || body.date;
  const hora = body.horario || body.hora;
  const barbeiro = body.barbeiro || "";
  if (!nome || typeof nome !== "string" || nome.trim().length < 2) return res.status(400).json({ erro: "Nome inválido" });
  if (!telefone || String(telefone).replace(/\D/g,"").length < 10) return res.status(400).json({ erro: "Telefone inválido" });
  const servico = servico_id
    ? config.servicos.find(s => s.id === Number(servico_id) && s.ativo)
    : config.servicos.find(s => s.nome === servico_nome && s.ativo);
  if (!servico) return res.status(400).json({ erro: "Serviço inválido" });
  const dataNorm = normalizarData(data);
  if (!validarData(dataNorm)) return res.status(400).json({ erro: "Data inválida" });
  if (!/^\d{2}:\d{2}$/.test(hora || "")) return res.status(400).json({ erro: "Hora inválida" });

  const hoje = new Date(); hoje.setHours(0,0,0,0);
  const dataAg = new Date(dataNorm + "T00:00:00");
  if (dataAg < hoje) return res.status(400).json({ erro: "Data já passou" });
  const agora = new Date();
  if (dataAg.getTime() === hoje.getTime()) {
    const minutosAgora = agora.getHours() * 60 + agora.getMinutes();
    if (horaParaMin(hora) <= minutosAgora) {
      return res.status(400).json({ erro: "Este horário já passou" });
    }
  }

  if (!barbeiro) return res.status(400).json({ erro: "Escolha um barbeiro" });
  const jaExiste = bookings.find(b => b.data === dataNorm && b.hora === hora && b.barbeiro === barbeiro);
  if (jaExiste) return res.status(409).json({ erro: "Horário já reservado. Escolha outro horário." });

  const novo = {
    id: proximoId++,
    nome: nome.trim(),
    telefone: String(telefone).trim(),
    servico_id: servico.id,
    servico: servico_nome || servico.nome,
    preco: servico.preco,
    barbeiro,
    data: dataNorm,
    hora,
    criado_em: new Date().toISOString()
  };
  bookings.push(novo);
  salvar(bookings);
  res.status(201).json(novo);
});

app.delete("/api/bookings/:id", (req, res) => {
  const id = Number(req.params.id);
  const antes = bookings.length;
  bookings = bookings.filter(b => b.id !== id);
  if (bookings.length === antes) return res.status(404).json({ erro: "Agendamento não encontrado" });
  salvar(bookings);
  res.json({ ok: true });
});

app.get("/api/health", (req, res) => res.json({ ok: true }));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(PORT, () => {
  console.log("BLACK GOLD BARBER");
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});