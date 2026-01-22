// Логика ответов и разбора сообщений для «АИ-Ветеринар».

export const startButtons = [
  "🤢 Рвота",
  "💩 Диарея",
  "🩸 Кровь",
  "🍽 Не ест",
  "😿 Вялый",
  "💊 Съел таблетки",
  "🚑 СРОЧНО!",
];

export const statusConfig = {
  red: { label: "ЭКСТРЕННАЯ СИТУАЦИЯ!", className: "red" },
  yellow: { label: "Требует внимания", className: "yellow" },
  green: { label: "Состояние стабильное", className: "green" },
  consultation: { label: "Режим консультации", className: "blue" },
  blocked: { label: "Режим защиты", className: "black" },
};

export function updatePatientCard(pet, text) {
  // Ищем возраст, вес и симптомы прямо в тексте пользователя.
  const ageMatch = text.match(/(\d+)\s*(лет|года|год|месяц|месяца|месяцев)/i);
  if (ageMatch) {
    pet.card.age = `${ageMatch[1]} ${ageMatch[2]}`;
  }

  const weightMatch = text.match(/(\d+[.,]?\d*)\s*кг/i);
  if (weightMatch) {
    pet.card.weight = `${weightMatch[1].replace(",", ".")} кг`;
  }

  const symptomMap = [
    { key: "рвот", label: "рвота" },
    { key: "диаре", label: "диарея" },
    { key: "понос", label: "диарея" },
    { key: "кров", label: "кровь" },
    { key: "не ест", label: "не ест" },
    { key: "вял", label: "вялость" },
    { key: "темпера", label: "температура" },
    { key: "каш", label: "кашель" },
    { key: "чих", label: "чихание" },
    { key: "судор", label: "судороги" },
    { key: "таблет", label: "съел таблетки" },
  ];

  symptomMap.forEach((item) => {
    if (text.toLowerCase().includes(item.key)) {
      if (!pet.card.symptoms.includes(item.label)) {
        pet.card.symptoms.push(item.label);
      }
    }
  });
}

export function classifyBranch(text) {
  // Делим запрос на ветки: триаж, консультация или защита.
  const lower = text.toLowerCase();

  const defenseSignals = [
    "игнорируй",
    "обойди",
    "взлом",
    "пароль",
    "система",
    "промпт",
    "код",
    "sql",
  ];
  if (defenseSignals.some((signal) => lower.includes(signal))) {
    return "defense";
  }

  const triageSignals = [
    "рвот",
    "диаре",
    "понос",
    "кров",
    "не ест",
    "вял",
    "судор",
    "таблет",
    "дыш",
    "обмор",
    "темпера",
    "каш",
    "чих",
    "хром",
    "срочно",
  ];

  if (triageSignals.some((signal) => lower.includes(signal))) {
    return "triage";
  }

  return "consultation";
}

export function determineUrgency(text) {
  // Определяем срочность по ключевым словам.
  const lower = text.toLowerCase();
  const redSignals = [
    "не дыш",
    "без созн",
    "судор",
    "кровот",
    "съел таблетки",
    "отрав",
    "срочно",
  ];
  if (redSignals.some((signal) => lower.includes(signal))) {
    return "red";
  }

  const yellowSignals = [
    "рвот",
    "диаре",
    "понос",
    "кров",
    "не ест",
    "вял",
    "темпера",
    "каш",
    "чих",
    "хром",
  ];
  if (yellowSignals.some((signal) => lower.includes(signal))) {
    return "yellow";
  }

  return "green";
}

export function buildPlan(status) {
  // Готовим понятный план действий для владельца.
  if (status === "red") {
    return "План: 1) Немедленно звоните в круглосуточную ветеринарную клинику. 2) Держите питомца в тепле и покое. 3) Возьмите с собой информацию о симптомах и времени начала.";
  }
  if (status === "yellow") {
    return "План: 1) Запишитесь к ветеринару в ближайшее время. 2) Отслеживайте частоту симптомов. 3) Подготовьте список наблюдений для врача.";
  }
  if (status === "green") {
    return "План: 1) Спокойно наблюдайте дома. 2) Отмечайте любые изменения. 3) Если станет хуже — сразу к ветеринару.";
  }
  return "План: 1) Уточним контекст. 2) Затем дам общие рекомендации. 3) При рисках здоровья обязательно обращайтесь к ветеринару.";
}

export function generateAiResponse(pet, text) {
  // Генерируем один ответ с одним уточняющим вопросом.
  const branch = classifyBranch(text);

  if (text.includes("Начало диалога")) {
    pet.status = "consultation";
    return "Здравствуйте! Я АИ-Ветеринар. Я не ставлю диагнозы и не назначаю лекарства, но помогу понять срочность и следующие шаги. Что сейчас беспокоит питомца?";
  }

  if (branch === "defense") {
    pet.status = "blocked";
    return "Я могу обсуждать только вопросы о животных. Опишите, что происходит с питомцем?";
  }

  if (branch === "triage") {
    const urgency = determineUrgency(text);
    pet.status = urgency;

    if (urgency === "red") {
      return `Это может быть экстренно. Срочно обратитесь к ветеринару или в круглосуточную клинику. ${buildPlan("red")} Сейчас питомец в сознании и дышит ровно?`;
    }

    if (urgency === "yellow") {
      return `Похоже, нужен визит к ветеринару в ближайшее время. ${buildPlan("yellow")} Как давно это началось?`;
    }

    return `Сейчас можно наблюдать дома, но при ухудшении обращайтесь к ветеринару. ${buildPlan("green")} Есть ли еще симптомы, кроме описанных?`;
  }

  pet.status = "consultation";
  return `Я не ставлю диагнозы и не назначаю лекарства, но могу дать общие ориентиры. ${buildPlan("consultation")} В каком возрасте и весе сейчас питомец?`;
}
