const PLAN_DAYS = 28;
const STORAGE_KEY = "fatLossCheckin.v2";

const trainingCycle = [
  {
    type: "climb",
    label: "爬坡",
    task: "跑步机爬坡30-45分钟。坡度6%-12%，速度4.5-6.0km/h，以能说短句但不轻松为准。"
  },
  {
    type: "strength",
    label: "臀腿核心",
    task: "臀桥、椅子深蹲、反向箭步蹲、侧卧蚌式、死虫、平板支撑、鸟狗。每个动作2-3组。"
  },
  {
    type: "climb",
    label: "爬坡",
    task: "跑步机爬坡30-45分钟。前5分钟热身，主体保持稳定呼吸，最后5分钟放慢。"
  },
  {
    type: "rest",
    label: "休息",
    task: "休息日不补训练。可散步20分钟或拉伸8分钟，重点恢复睡眠和腿部疲劳。"
  },
  {
    type: "strength",
    label: "臀腿核心",
    task: "臀腿核心训练25-35分钟。动作慢，膝盖对齐脚尖，腰背不塌，保留2次余力。"
  },
  {
    type: "climb",
    label: "爬坡",
    task: "跑步机爬坡35-45分钟。状态好再加坡度，不用冲速度。"
  },
  {
    type: "rest",
    label: "休息",
    task: "完整休息。准备下周食材：鸡蛋、豆腐、鸡胸、青菜、玉米、红薯、无糖酸奶。"
  }
];

const mealPools = {
  breakfast: [
    "茶叶蛋2个 + 无糖豆浆1杯 + 玉米半根，适合便利店快速解决。",
    "燕麦30-40g + 纯牛奶/无糖酸奶 + 苹果半个，办公室可冲泡。",
    "全麦馒头半个到1个 + 鸡蛋1-2个 + 黄瓜/番茄，便宜耐饿。",
    "红薯1个 + 无糖酸奶1杯 + 水煮蛋1个，通勤前可带走。"
  ],
  lunch: [
    "食堂：米饭半碗到1碗 + 去皮鸡腿/鱼/瘦肉 + 两份青菜，少油少酱。",
    "便利店：鸡胸/卤牛肉/茶叶蛋 + 玉米/饭团半个 + 沙拉或黄瓜番茄。",
    "自带饭：米饭半碗 + 番茄炒蛋/豆腐 + 包菜/青菜，油控制在1勺内。",
    "外卖：黄焖鸡去皮少汤/轻食/麻辣烫清汤，主食半份，额外加豆腐和青菜。"
  ],
  dinner: [
    "番茄鸡蛋 + 清炒/水煮青菜 + 半碗米饭，训练日保留主食。",
    "豆腐青菜汤 + 凉拌黄瓜 + 玉米半根，休息日晚餐更轻。",
    "冷冻虾仁/鸡胸 + 西兰花/包菜 + 红薯半个，15分钟内完成。",
    "紫菜蛋花汤 + 豆干/卤牛肉 + 大份生菜，晚归时少油快吃。"
  ]
};

const fixedTasks = [
  { id: "breakfast", title: "早餐", kind: "meal" },
  { id: "lunch", title: "午餐", kind: "meal" },
  { id: "dinner", title: "晚餐", kind: "meal" },
  { id: "drink", title: "饮水和饮料", detail: "水1.8-2.5L；不喝奶茶、含糖饮料和酒。黑咖啡、茶、无糖气泡水可以。", kind: "habit" },
  { id: "training", title: "训练/休息", kind: "training" }
];

const calendarGrid = document.querySelector("#calendarGrid");
const startDateInput = document.querySelector("#startDate");
const selectedDateInput = document.querySelector("#selectedDate");
const dayLabel = document.querySelector("#dayLabel");
const selectedTitle = document.querySelector("#selectedTitle");
const trainingBadge = document.querySelector("#trainingBadge");
const taskList = document.querySelector("#taskList");
const overallRate = document.querySelector("#overallRate");
const todayRate = document.querySelector("#todayRate");
const completeDays = document.querySelector("#completeDays");
const photoDays = document.querySelector("#photoDays");
const exportDialog = document.querySelector("#exportDialog");
const exportText = document.querySelector("#exportText");
const photoInput = document.querySelector("#photoInput");
const photoPreview = document.querySelector("#photoPreview");
const removePhoto = document.querySelector("#removePhoto");
const recordInputs = {
  weight: document.querySelector("#weightInput"),
  waist: document.querySelector("#waistInput"),
  calories: document.querySelector("#calorieInput"),
  hunger: document.querySelector("#hungerInput"),
  note: document.querySelector("#noteInput")
};

let state = loadState();
let selectedDate = clampDate(todayISO());

function loadState() {
  const fallback = { startDate: todayISO(), checks: {}, records: {}, photos: {} };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch {
    return fallback;
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

function todayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function parseISO(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function addDays(value, days) {
  const date = parseISO(value);
  date.setDate(date.getDate() + days);
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

function dateDiff(a, b) {
  return Math.round((parseISO(a) - parseISO(b)) / 86400000);
}

function clampDate(value) {
  if (value < state.startDate) return state.startDate;
  const end = addDays(state.startDate, PLAN_DAYS - 1);
  if (value > end) return end;
  return value;
}

function dayIndex(dateValue) {
  return Math.min(Math.max(dateDiff(dateValue, state.startDate), 0), PLAN_DAYS - 1);
}

function trainingFor(index) {
  return trainingCycle[index % 7];
}

function mealDetail(id, index) {
  const key = id === "breakfast" ? "breakfast" : id === "lunch" ? "lunch" : "dinner";
  return mealPools[key][index % mealPools[key].length];
}

function taskDetail(task, index) {
  if (task.kind === "meal") return mealDetail(task.id, index);
  if (task.kind === "training") return trainingFor(index).task;
  return task.detail;
}

function checkKey(dateValue, taskId) {
  return `${dateValue}:${taskId}`;
}

function countCompleted(dateValue) {
  return fixedTasks.filter((task) => state.checks[checkKey(dateValue, task.id)]).length;
}

function isComplete(dateValue) {
  return countCompleted(dateValue) === fixedTasks.length;
}

function renderAll() {
  selectedDate = clampDate(selectedDate);
  startDateInput.value = state.startDate;
  selectedDateInput.min = state.startDate;
  selectedDateInput.max = addDays(state.startDate, PLAN_DAYS - 1);
  selectedDateInput.value = selectedDate;
  renderCalendar();
  renderDay();
  renderStats();
}

function renderCalendar() {
  calendarGrid.innerHTML = "";
  const leadingBlanks = (parseISO(state.startDate).getDay() + 6) % 7;
  for (let i = 0; i < leadingBlanks; i += 1) {
    const blank = document.createElement("span");
    blank.className = "day-cell blank";
    calendarGrid.append(blank);
  }
  for (let i = 0; i < PLAN_DAYS; i += 1) {
    const date = addDays(state.startDate, i);
    const training = trainingFor(i);
    const button = document.createElement("button");
    button.type = "button";
    button.className = `day-cell ${training.type}`;
    if (date === selectedDate) button.classList.add("active");
    if (isComplete(date)) button.classList.add("complete");
    button.addEventListener("click", () => {
      selectedDate = date;
      renderAll();
    });

    const dateText = document.createElement("span");
    dateText.className = "date";
    dateText.textContent = date.slice(5);
    const dayText = document.createElement("span");
    dayText.className = "day";
    dayText.textContent = `D${i + 1}`;
    const typeText = document.createElement("span");
    typeText.className = `type badge ${training.type}`;
    typeText.textContent = training.label;
    const marks = document.createElement("span");
    marks.className = "marks";
    marks.innerHTML = `<span>${countCompleted(date)}/${fixedTasks.length}</span><span>${state.photos[date] ? "照片" : ""}</span>`;

    button.append(dateText, dayText, typeText, marks);
    calendarGrid.append(button);
  }
}

function renderDay() {
  const index = dayIndex(selectedDate);
  const training = trainingFor(index);
  dayLabel.textContent = `Day ${index + 1}`;
  selectedTitle.textContent = selectedDate;
  trainingBadge.textContent = training.label;
  trainingBadge.className = `badge ${training.type}`;

  taskList.innerHTML = "";
  fixedTasks.forEach((task) => {
    const label = document.createElement("label");
    label.className = "task";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = Boolean(state.checks[checkKey(selectedDate, task.id)]);
    input.addEventListener("change", () => {
      if (input.checked) state.checks[checkKey(selectedDate, task.id)] = true;
      else delete state.checks[checkKey(selectedDate, task.id)];
      saveState();
      renderCalendar();
      renderStats();
    });

    const content = document.createElement("span");
    const title = document.createElement("strong");
    title.textContent = task.title;
    const detail = document.createElement("p");
    detail.textContent = taskDetail(task, index);
    content.append(title, detail);
    label.append(input, content);
    taskList.append(label);
  });

  renderRecord();
  renderPhoto();
}

function renderRecord() {
  const record = state.records[selectedDate] || {};
  Object.entries(recordInputs).forEach(([key, input]) => {
    input.value = record[key] || "";
  });
}

function renderPhoto() {
  const photo = state.photos[selectedDate];
  photoPreview.innerHTML = "";
  if (!photo) {
    photoPreview.textContent = "还没有上传照片";
    removePhoto.hidden = true;
    return;
  }
  const img = document.createElement("img");
  img.src = photo;
  img.alt = `${selectedDate} 饮食照片`;
  photoPreview.append(img);
  removePhoto.hidden = false;
}

function renderStats() {
  let doneTasks = 0;
  let doneDays = 0;
  for (let i = 0; i < PLAN_DAYS; i += 1) {
    const date = addDays(state.startDate, i);
    const daily = countCompleted(date);
    doneTasks += daily;
    if (daily === fixedTasks.length) doneDays += 1;
  }
  overallRate.textContent = `${Math.round((doneTasks / (PLAN_DAYS * fixedTasks.length)) * 100)}%`;
  todayRate.textContent = `${countCompleted(selectedDate)}/${fixedTasks.length}`;
  completeDays.textContent = `${doneDays}天`;
  photoDays.textContent = `${countPlanPhotos()}张`;
}

function countPlanPhotos() {
  let total = 0;
  for (let i = 0; i < PLAN_DAYS; i += 1) {
    if (state.photos[addDays(state.startDate, i)]) total += 1;
  }
  return total;
}

function saveRecordField(key, value) {
  const record = { ...(state.records[selectedDate] || {}) };
  if (value.trim()) record[key] = value.trim();
  else delete record[key];
  state.records[selectedDate] = record;
  if (!Object.keys(record).length) delete state.records[selectedDate];
  saveState();
}

function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const maxSide = 760;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.62));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function handlePhotoUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  try {
    state.photos[selectedDate] = await compressImage(file);
    if (!saveState()) {
      delete state.photos[selectedDate];
      window.alert("照片保存失败，浏览器本地空间可能不够。可以删除旧照片，或上传截图/压缩图。");
      return;
    }
    renderCalendar();
    renderStats();
    renderPhoto();
  } catch {
    window.alert("照片读取失败，请换一张图片。");
  } finally {
    photoInput.value = "";
  }
}

function exportRecords() {
  const lines = ["28天减脂打卡记录", `开始日期：${state.startDate}`, ""];
  for (let i = 0; i < PLAN_DAYS; i += 1) {
    const date = addDays(state.startDate, i);
    const training = trainingFor(i);
    const record = state.records[date] || {};
    lines.push(`Day ${i + 1} ${date}｜${training.label}｜完成 ${countCompleted(date)}/${fixedTasks.length}`);
    fixedTasks.forEach((task) => {
      const done = state.checks[checkKey(date, task.id)] ? "完成" : "未完成";
      lines.push(`- ${task.title}：${done}`);
    });
    const recordLine = [
      record.weight ? `体重 ${record.weight}kg` : "",
      record.waist ? `腰围 ${record.waist}cm` : "",
      record.calories ? `热量 ${record.calories}kcal` : "",
      record.hunger ? `饥饿 ${record.hunger}/5` : "",
      state.photos[date] ? "有照片" : ""
    ].filter(Boolean).join("；");
    if (recordLine) lines.push(`记录：${recordLine}`);
    if (record.note) lines.push(`备注：${record.note}`);
    lines.push("");
  }
  exportText.value = lines.join("\n");
  exportDialog.showModal();
}

function resetAll() {
  const confirmed = window.confirm("确定清空全部打卡、记录和照片？");
  if (!confirmed) return;
  state = { startDate: todayISO(), checks: {}, records: {}, photos: {} };
  selectedDate = state.startDate;
  saveState();
  renderAll();
}

startDateInput.addEventListener("change", () => {
  const confirmed = window.confirm("修改开始日期会保留原记录，但日历对应关系会变化。继续？");
  if (!confirmed) {
    startDateInput.value = state.startDate;
    return;
  }
  state.startDate = startDateInput.value || todayISO();
  selectedDate = clampDate(selectedDate);
  saveState();
  renderAll();
});

selectedDateInput.addEventListener("change", () => {
  selectedDate = clampDate(selectedDateInput.value);
  renderAll();
});

document.querySelector("#prevDay").addEventListener("click", () => {
  selectedDate = clampDate(addDays(selectedDate, -1));
  renderAll();
});

document.querySelector("#nextDay").addEventListener("click", () => {
  selectedDate = clampDate(addDays(selectedDate, 1));
  renderAll();
});

document.querySelector("#todayButton").addEventListener("click", () => {
  selectedDate = clampDate(todayISO());
  renderAll();
});

document.querySelector("#exportButton").addEventListener("click", exportRecords);
document.querySelector("#resetButton").addEventListener("click", resetAll);
photoInput.addEventListener("change", handlePhotoUpload);
removePhoto.addEventListener("click", () => {
  delete state.photos[selectedDate];
  saveState();
  renderCalendar();
  renderStats();
  renderPhoto();
});

Object.entries(recordInputs).forEach(([key, input]) => {
  input.addEventListener("input", () => saveRecordField(key, input.value));
});

renderAll();
