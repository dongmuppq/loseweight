const PLAN_DAYS = 28;
const STORAGE_KEY = "fatLossCheckin.v2";
const SUPABASE_CONFIG_KEY = "fatLossCheckin.supabaseConfig.v1";
const SUPABASE_CDN = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
const PLAN_TABLE = "plans";
const PHOTO_BUCKET = "diet-photos";
const DEPLOYED_SUPABASE_CONFIG =
  typeof window !== "undefined" ? window.FAT_LOSS_SUPABASE || {} : {};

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
const selectedDateInput = document.querySelector("#selectedDate");
const dayLabel = document.querySelector("#dayLabel");
const selectedTitle = document.querySelector("#selectedTitle");
const trainingBadge = document.querySelector("#trainingBadge");
const taskList = document.querySelector("#taskList");
const overallRate = document.querySelector("#overallRate");
const todayRate = document.querySelector("#todayRate");
const completeDays = document.querySelector("#completeDays");
const photoDays = document.querySelector("#photoDays");
const accountDialog = document.querySelector("#accountDialog");
const accountDialogTitle = document.querySelector("#accountDialogTitle");
const accountButton = document.querySelector("#accountButton");
const accountStatus = document.querySelector("#accountStatus");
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
const supabaseUrlInput = document.querySelector("#supabaseUrl");
const supabaseAnonKeyInput = document.querySelector("#supabaseAnonKey");
const authEmailInput = document.querySelector("#authEmail");
const authPasswordInput = document.querySelector("#authPassword");
const syncStatus = document.querySelector("#syncStatus");
const loginButton = document.querySelector("#loginButton");
const registerButton = document.querySelector("#registerButton");
const logoutButton = document.querySelector("#logoutButton");
const syncNowButton = document.querySelector("#syncNowButton");
const saveSupabaseConfigButton = document.querySelector("#saveSupabaseConfig");
const syncConfigBox = document.querySelector(".sync-config");

let state = loadState();
let selectedDate = clampDate(todayISO());
let supabaseClient = null;
let currentUser = null;
let syncTimer = null;
let suppressSync = false;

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
    scheduleCloudSave();
    return true;
  } catch {
    return false;
  }
}

function loadSupabaseConfig() {
  const deployedUrl = normalizeSupabaseUrl(
    DEPLOYED_SUPABASE_CONFIG.url || DEPLOYED_SUPABASE_CONFIG.supabaseUrl || ""
  );
  const deployedAnonKey =
    DEPLOYED_SUPABASE_CONFIG.anonKey || DEPLOYED_SUPABASE_CONFIG.publishableKey || "";
  if (deployedUrl && deployedAnonKey && isValidSupabaseUrl(deployedUrl)) {
    return { url: deployedUrl, anonKey: deployedAnonKey, locked: true };
  }
  try {
    return JSON.parse(localStorage.getItem(SUPABASE_CONFIG_KEY)) || {};
  } catch {
    return {};
  }
}

function saveSupabaseConfig(config) {
  localStorage.setItem(SUPABASE_CONFIG_KEY, JSON.stringify(config));
}

function normalizeSupabaseUrl(value) {
  const raw = value.trim();
  if (!raw) return "";
  try {
    const url = new URL(raw);
    const dashboardMatch = url.pathname.match(/\/project\/([a-z0-9-]+)/i);
    if (url.hostname === "supabase.com" && dashboardMatch) {
      return `https://${dashboardMatch[1]}.supabase.co`;
    }
    return `${url.protocol}//${url.hostname}`;
  } catch {
    return raw;
  }
}

function isValidSupabaseUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.endsWith(".supabase.co");
  } catch {
    return false;
  }
}

function setSyncStatus(message) {
  syncStatus.textContent = message;
  if (currentUser) accountStatus.textContent = currentUser.email || "已登录";
  else if (supabaseClient) accountStatus.textContent = "未登录";
  else accountStatus.textContent = "本地保存";
}

function setConfigUiLocked(locked) {
  syncConfigBox.hidden = locked;
  accountDialogTitle.textContent = locked ? "账号登录" : "账号同步";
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

async function renderPhoto() {
  const photo = state.photos[selectedDate];
  photoPreview.innerHTML = "";
  if (!photo) {
    photoPreview.textContent = "还没有上传照片";
    removePhoto.hidden = true;
    return;
  }
  photoPreview.textContent = "正在加载照片...";
  const src = await getPhotoSrc(photo);
  photoPreview.innerHTML = "";
  if (!src) {
    photoPreview.textContent = "登录后可查看云端照片";
    removePhoto.hidden = false;
    return;
  }
  const img = document.createElement("img");
  img.src = src;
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

function scheduleCloudSave() {
  if (suppressSync || !supabaseClient || !currentUser) return;
  window.clearTimeout(syncTimer);
  syncTimer = window.setTimeout(() => {
    savePlanToCloudNow();
  }, 700);
}

function normalizeRemoteState(remoteState, startDate) {
  return {
    startDate: startDate || remoteState?.startDate || todayISO(),
    checks: remoteState?.checks || {},
    records: remoteState?.records || {},
    photos: remoteState?.photos || {}
  };
}

async function savePlanToCloudNow() {
  if (!supabaseClient || !currentUser) return;
  setSyncStatus("正在同步...");
  const payload = {
    user_id: currentUser.id,
    start_date: state.startDate,
    state,
    updated_at: new Date().toISOString()
  };
  const { error } = await supabaseClient
    .from(PLAN_TABLE)
    .upsert(payload, { onConflict: "user_id" });
  if (error) {
    setSyncStatus(`同步失败：${error.message}`);
    return;
  }
  setSyncStatus(`已同步：${new Date().toLocaleTimeString()}`);
}

async function loadPlanFromCloud() {
  if (!supabaseClient || !currentUser) return;
  setSyncStatus("正在拉取云端计划...");
  const { data, error } = await supabaseClient
    .from(PLAN_TABLE)
    .select("start_date,state,updated_at")
    .eq("user_id", currentUser.id)
    .maybeSingle();

  if (error) {
    setSyncStatus(`拉取失败：${error.message}`);
    return;
  }

  if (!data) {
    await savePlanToCloudNow();
    return;
  }

  suppressSync = true;
  state = normalizeRemoteState(data.state, data.start_date);
  selectedDate = clampDate(selectedDate);
  saveState();
  suppressSync = false;
  renderAll();
  setSyncStatus(`已加载云端计划：${data.updated_at ? new Date(data.updated_at).toLocaleString() : "无更新时间"}`);
}

async function initSupabase() {
  const config = loadSupabaseConfig();
  setConfigUiLocked(Boolean(config.locked));
  supabaseUrlInput.value = config.url || "";
  supabaseAnonKeyInput.value = config.anonKey || "";
  if (!config.url || !config.anonKey) {
    updateAuthUi();
    setSyncStatus("当前仅本地保存。");
    return;
  }

  try {
    setSyncStatus("正在连接 Supabase...");
    const { createClient } = await import(SUPABASE_CDN);
    supabaseClient = createClient(config.url, config.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true }
    });
    const { data, error } = await supabaseClient.auth.getUser();
    if (error && error.message !== "Auth session missing!") throw error;
    currentUser = data?.user || null;
    supabaseClient.auth.onAuthStateChange((_event, session) => {
      currentUser = session?.user || null;
      updateAuthUi();
      if (currentUser) loadPlanFromCloud();
    });
    updateAuthUi();
    if (currentUser) await loadPlanFromCloud();
    else setSyncStatus(config.locked ? "请登录或注册账号。" : "Supabase 已配置，请登录或注册。");
  } catch (error) {
    supabaseClient = null;
    currentUser = null;
    updateAuthUi();
    setSyncStatus(`Supabase 连接失败：${error.message}`);
  }
}

function updateAuthUi() {
  const configured = Boolean(supabaseClient);
  const signedIn = Boolean(currentUser);
  loginButton.disabled = !configured || signedIn;
  registerButton.disabled = !configured || signedIn;
  logoutButton.disabled = !configured || !signedIn;
  syncNowButton.disabled = !configured || !signedIn;
  if (signedIn) authEmailInput.value = currentUser.email || authEmailInput.value;
  if (signedIn) accountStatus.textContent = currentUser.email || "已登录";
  else if (configured) accountStatus.textContent = "未登录";
  else accountStatus.textContent = "本地保存";
}

async function registerAccount() {
  if (!supabaseClient) return;
  const email = authEmailInput.value.trim();
  const password = authPasswordInput.value;
  if (!email || !password) {
    setSyncStatus("请输入邮箱和密码。");
    return;
  }
  setSyncStatus("正在注册...");
  const { data, error } = await supabaseClient.auth.signUp({ email, password });
  if (error) {
    setSyncStatus(`注册失败：${error.message}`);
    return;
  }
  currentUser = data.user || null;
  updateAuthUi();
  if (data.session) await loadPlanFromCloud();
  else setSyncStatus("注册成功，请按 Supabase 邮件设置确认要求完成登录。");
}

async function loginAccount() {
  if (!supabaseClient) return;
  const email = authEmailInput.value.trim();
  const password = authPasswordInput.value;
  if (!email || !password) {
    setSyncStatus("请输入邮箱和密码。");
    return;
  }
  setSyncStatus("正在登录...");
  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
  if (error) {
    setSyncStatus(`登录失败：${error.message}`);
    return;
  }
  currentUser = data.user || null;
  updateAuthUi();
  await loadPlanFromCloud();
}

async function logoutAccount() {
  if (!supabaseClient) return;
  await supabaseClient.auth.signOut();
  currentUser = null;
  updateAuthUi();
  setSyncStatus("已退出，当前仅本地保存。");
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

function dataUrlToBlob(dataUrl) {
  const [meta, payload] = dataUrl.split(",");
  const mime = meta.match(/data:(.*);base64/)?.[1] || "image/jpeg";
  const binary = atob(payload);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

async function uploadPhotoToCloud(dataUrl) {
  if (!supabaseClient || !currentUser) return dataUrl;
  const blob = dataUrlToBlob(dataUrl);
  const path = `${currentUser.id}/${selectedDate}-${Date.now()}.jpg`;
  const { error } = await supabaseClient.storage
    .from(PHOTO_BUCKET)
    .upload(path, blob, { contentType: "image/jpeg", upsert: true });
  if (error) throw error;
  return { bucket: PHOTO_BUCKET, path };
}

async function getPhotoSrc(photo) {
  if (typeof photo === "string" && photo.startsWith("data:")) return photo;
  const path = typeof photo === "string" ? photo : photo?.path;
  const bucket = typeof photo === "object" && photo?.bucket ? photo.bucket : PHOTO_BUCKET;
  if (!path || !supabaseClient) return "";
  const { data, error } = await supabaseClient.storage.from(bucket).createSignedUrl(path, 3600);
  if (error) return "";
  return data.signedUrl;
}

async function removePhotoFromCloud(photo) {
  const path = typeof photo === "string" ? "" : photo?.path;
  const bucket = typeof photo === "object" && photo?.bucket ? photo.bucket : PHOTO_BUCKET;
  if (!path || !supabaseClient) return;
  await supabaseClient.storage.from(bucket).remove([path]);
}

async function handlePhotoUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  try {
    setSyncStatus(currentUser ? "正在上传照片..." : "照片保存到本地。登录后可同步到云端。");
    const compressed = await compressImage(file);
    state.photos[selectedDate] = await uploadPhotoToCloud(compressed);
    if (!saveState()) {
      delete state.photos[selectedDate];
      window.alert("照片保存失败，浏览器本地空间可能不够。可以删除旧照片，或上传截图/压缩图。");
      return;
    }
    await savePlanToCloudNow();
    renderCalendar();
    renderStats();
    renderPhoto();
  } catch (error) {
    window.alert(`照片处理失败：${error.message || "请换一张图片"}`);
    setSyncStatus("照片上传失败，打卡数据仍保存在本地。");
  } finally {
    photoInput.value = "";
  }
}

function resetAll() {
  const confirmed = window.confirm("确定清空全部打卡、记录和照片？");
  if (!confirmed) return;
  state = { startDate: todayISO(), checks: {}, records: {}, photos: {} };
  selectedDate = state.startDate;
  saveState();
  renderAll();
}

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

document.querySelector("#resetButton").addEventListener("click", resetAll);
accountButton.addEventListener("click", () => accountDialog.showModal());
photoInput.addEventListener("change", handlePhotoUpload);
removePhoto.addEventListener("click", async () => {
  const photo = state.photos[selectedDate];
  delete state.photos[selectedDate];
  saveState();
  await removePhotoFromCloud(photo);
  await savePlanToCloudNow();
  renderCalendar();
  renderStats();
  renderPhoto();
});

saveSupabaseConfigButton.addEventListener("click", async () => {
  const normalizedUrl = normalizeSupabaseUrl(supabaseUrlInput.value);
  const config = {
    url: normalizedUrl,
    anonKey: supabaseAnonKeyInput.value.trim()
  };
  if (!config.url || !config.anonKey) {
    setSyncStatus("请输入 Supabase URL 和 anon key。");
    return;
  }
  if (!isValidSupabaseUrl(config.url)) {
    setSyncStatus("Supabase URL 应该类似：https://项目ref.supabase.co。不要填写 dashboard 页面地址。");
    return;
  }
  supabaseUrlInput.value = config.url;
  saveSupabaseConfig(config);
  supabaseClient = null;
  currentUser = null;
  await initSupabase();
});

loginButton.addEventListener("click", loginAccount);
registerButton.addEventListener("click", registerAccount);
logoutButton.addEventListener("click", logoutAccount);
syncNowButton.addEventListener("click", savePlanToCloudNow);

Object.entries(recordInputs).forEach(([key, input]) => {
  input.addEventListener("input", () => saveRecordField(key, input.value));
});

renderAll();
initSupabase();
