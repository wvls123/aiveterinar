import {
  startButtons,
  statusConfig,
  generateAiResponse,
  updatePatientCard,
} from "./logic.js";

const state = {
  pets: [],
  activePetId: null,
  counters: {},
};

const screenStart = document.getElementById("screenStart");
const screenChat = document.getElementById("screenChat");
const petList = document.getElementById("petList");
const chatWindow = document.getElementById("chatWindow");
const chatForm = document.getElementById("chatForm");
const chatInput = document.getElementById("chatInput");
const suggestions = document.getElementById("suggestions");
const statusBanner = document.getElementById("statusBanner");
const statusText = document.getElementById("statusText");

function switchScreen(showChat) {
  screenStart.setAttribute("aria-hidden", showChat ? "true" : "false");
  screenChat.setAttribute("aria-hidden", showChat ? "false" : "true");
}

function createPet(type) {
  state.counters[type] = (state.counters[type] || 0) + 1;
  const id = `${type}-${Date.now()}-${state.counters[type]}`;
  return {
    id,
    type,
    name: `${type} #${state.counters[type]}`,
    messages: [],
    status: "consultation",
    card: {
      age: "не указано",
      weight: "не указано",
      symptoms: [],
    },
    isFresh: true,
  };
}

function addMessage(pet, role, text) {
  pet.messages.push({ role, text, time: new Date().toISOString() });
}

function selectPet(petId) {
  state.activePetId = petId;
  switchScreen(true);
  render();
}

function getActivePet() {
  return state.pets.find((pet) => pet.id === state.activePetId);
}

function updateStatusBanner(pet) {
  const config = statusConfig[pet.status] || statusConfig.consultation;
  statusBanner.className = `status-banner ${config.className}`;
  statusText.textContent = config.label;
}

function renderSidebar() {
  petList.innerHTML = "";
  state.pets.forEach((pet) => {
    const card = document.createElement("div");
    card.className = `pet-card ${pet.id === state.activePetId ? "active" : ""}`;
    card.addEventListener("click", () => selectPet(pet.id));

    const title = document.createElement("h3");
    title.textContent = pet.name;

    const status = document.createElement("span");
    const statusLabel = statusConfig[pet.status]?.label || "";
    status.className = "status-pill";
    status.style.background =
      pet.status === "red"
        ? "#ff4d4d"
        : pet.status === "yellow"
        ? "#ffd166"
        : pet.status === "green"
        ? "#2ed573"
        : pet.status === "blocked"
        ? "#0b0b0d"
        : "#3fa9f5";
    status.style.color = pet.status === "yellow" ? "#1a1400" : "#f5f5f5";
    status.textContent = statusLabel;

    const patient = document.createElement("div");
    patient.className = "patient-card";
    patient.innerHTML = `Карточка пациента:<br>
      Вид: ${pet.type}<br>
      Возраст: ${pet.card.age}<br>
      Вес: ${pet.card.weight}<br>
      Симптомы: ${pet.card.symptoms.length ? pet.card.symptoms.join(", ") : "нет"}`;

    card.appendChild(title);
    card.appendChild(status);
    card.appendChild(patient);
    petList.appendChild(card);
  });
}

function renderChat(pet) {
  chatWindow.innerHTML = "";
  pet.messages.forEach((message) => {
    const bubble = document.createElement("div");
    bubble.className = `message ${message.role}`;
    bubble.textContent = message.text;
    chatWindow.appendChild(bubble);
  });
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

function renderSuggestions(pet) {
  suggestions.innerHTML = "";
  const buttons = pet.isFresh ? startButtons : getContextSuggestions(pet);

  buttons.forEach((label) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "suggestion-button";
    const icon = document.createElement("span");
    icon.className = `suggestion-icon ${getSuggestionIconClass(label)}`;
    icon.setAttribute("aria-hidden", "true");

    const text = document.createElement("span");
    text.textContent = label;

    button.appendChild(icon);
    button.appendChild(text);
    button.addEventListener("click", () => {
      handleUserMessage(label);
    });
    suggestions.appendChild(button);
  });
}

function getSuggestionIconClass(label) {
  // Подбираем иконку для подсказки по тексту кнопки.
  const normalized = label.toLowerCase();
  if (normalized.includes("рвот")) return "suggestion-icon-vomit";
  if (normalized.includes("диар")) return "suggestion-icon-diarrhea";
  if (normalized.includes("кров")) return "suggestion-icon-blood";
  if (normalized.includes("не ест")) return "suggestion-icon-noeat";
  if (normalized.includes("вял")) return "suggestion-icon-sad";
  if (normalized.includes("таблет")) return "suggestion-icon-pills";
  if (normalized.includes("срочно")) return "suggestion-icon-urgent";
  if (normalized.includes("созн")) return "suggestion-icon-aware";
  if (normalized.includes("дыш")) return "suggestion-icon-breath";
  if (normalized.includes("судорог")) return "suggestion-icon-seizure";
  if (normalized.includes("ухудш")) return "suggestion-icon-worse";
  if (normalized.includes("аппетит")) return "suggestion-icon-appetite";
  if (normalized.includes("вода") || normalized.includes("пьет")) return "suggestion-icon-water";
  if (normalized.includes("поведение")) return "suggestion-icon-mood";
  if (normalized.includes("корм")) return "suggestion-icon-food";
  if (normalized.includes("прив")) return "suggestion-icon-vaccine";
  return "suggestion-icon-generic";
}

function getContextSuggestions(pet) {
  if (pet.status === "red") {
    return ["В сознании", "Не дышит ровно", "Кровотечение", "Судороги"];
  }
  if (pet.status === "yellow") {
    return ["Началось сегодня", "Ухудшается", "Ранее не было", "Была еда/вода"];
  }
  if (pet.status === "green") {
    return ["Аппетит нормальный", "Пьет воду", "Поведение обычное", "Других симптомов нет"];
  }
  if (pet.status === "blocked") {
    return ["Собака", "Кошка", "Рвота", "Диарея"];
  }
  return [
    "Сколько лет питомцу",
    "Чем кормите",
    "Есть ли хронические болезни",
    "Нужно ли прививки",
  ];
}

function handleUserMessage(text) {
  const pet = getActivePet();
  if (!pet) return;

  addMessage(pet, "user", text);
  updatePatientCard(pet, text);
  pet.isFresh = false;

  const aiText = generateAiResponse(pet, text);
  addMessage(pet, "ai", aiText);
  render();
}

function render() {
  const pet = getActivePet();
  renderSidebar();
  if (pet) {
    updateStatusBanner(pet);
    renderChat(pet);
    renderSuggestions(pet);
  }
}

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = chatInput.value.trim();
  if (!text) return;
  handleUserMessage(text);
  chatInput.value = "";
});

const petButtons = document.querySelectorAll(".pet-button");
petButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const type = button.dataset.pet;
    const pet = createPet(type);
    state.pets.push(pet);

    const introText = `Вид питомца: ${type}. Начало диалога.`;
    addMessage(pet, "user", introText);
    const aiText = generateAiResponse(pet, introText);
    addMessage(pet, "ai", aiText);

    selectPet(pet.id);
  });
});

const addPet = document.getElementById("addPet");
addPet.addEventListener("click", () => {
  switchScreen(false);
  state.activePetId = null;
  renderSidebar();
});

switchScreen(false);
