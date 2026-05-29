const defaultPeople = [
  { id: 1, name: "姜尧", phone: "13920244577", checked: false },
  { id: 2, name: "Lin", phone: "13718259780", checked: false },
  { id: 3, name: "Zdog", phone: "15618935780", checked: false },
  { id: 4, name: "二代目小呆", phone: "18589051642", checked: false },
  { id: 5, name: "魏楚杰", phone: "13015748589", checked: false },
  { id: 6, name: "Yanxi", phone: "13384664907", checked: false }
];

const storageKey = "ticket-check-web-data-v1";

let people = loadPeople();
let filter = "all";

const listEl = document.getElementById("list");
const checkedCountEl = document.getElementById("checkedCount");
const totalCountEl = document.getElementById("totalCount");
const progressTextEl = document.getElementById("progressText");
const remainTextEl = document.getElementById("remainText");
const progressFillEl = document.getElementById("progressFill");
const nameInput = document.getElementById("nameInput");
const phoneInput = document.getElementById("phoneInput");
const searchInput = document.getElementById("searchInput");
const addBtn = document.getElementById("addBtn");
const exportBtn = document.getElementById("exportBtn");
const importBtn = document.getElementById("importBtn");
const clearCheckedBtn = document.getElementById("clearCheckedBtn");
const resetBtn = document.getElementById("resetBtn");
const fileInput = document.getElementById("fileInput");
const toastEl = document.getElementById("toast");

function loadPeople() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return defaultPeople;
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return defaultPeople;
    return parsed;
  } catch {
    return defaultPeople;
  }
}

function savePeople() {
  localStorage.setItem(storageKey, JSON.stringify(people));
}

function render() {
  const keyword = searchInput.value.trim().toLowerCase();
  let result = people.filter((person) => {
    const matchedKeyword =
      person.name.toLowerCase().includes(keyword) ||
      person.phone.includes(keyword);

    const matchedFilter =
      filter === "all" ||
      (filter === "checked" && person.checked) ||
      (filter === "unchecked" && !person.checked);

    return matchedKeyword && matchedFilter;
  });

  updateStats();

  if (result.length === 0) {
    listEl.innerHTML = `<div class="empty">没有找到相关人员</div>`;
    return;
  }

  listEl.innerHTML = result
    .map(
      (person) => `
      <article class="ticket-card ${person.checked ? "checked" : ""}">
        <div>
          <h2 class="person-name">${escapeHtml(person.name)}</h2>
          <p class="person-phone">${escapeHtml(person.phone)}</p>
          <span class="status ${person.checked ? "checked" : ""}">
            ${person.checked ? "已验票" : "未验票"}
          </span>
        </div>
        <div class="actions">
          <button class="check-btn ${person.checked ? "cancel" : "confirm"}" data-action="toggle" data-id="${person.id}">
            ${person.checked ? "取消" : "验票"}
          </button>
          <button class="delete-btn" data-action="delete" data-id="${person.id}">
            删除
          </button>
        </div>
      </article>
    `
    )
    .join("");
}

function updateStats() {
  const total = people.length;
  const checked = people.filter((person) => person.checked).length;
  const remain = total - checked;
  const percent = total === 0 ? 0 : Math.round((checked / total) * 100);

  checkedCountEl.textContent = checked;
  totalCountEl.textContent = total;
  progressTextEl.textContent = `验票进度：${percent}%`;
  remainTextEl.textContent = `剩余：${remain} 人`;
  progressFillEl.style.width = `${percent}%`;
}

function addPerson() {
  const name = nameInput.value.trim();
  const phone = phoneInput.value.trim();

  if (!name || !phone) {
    showToast("姓名和手机号都要填写");
    return;
  }

  if (people.some((person) => person.phone === phone)) {
    showToast("这个手机号已经在名单里");
    return;
  }

  people.unshift({
    id: Date.now(),
    name,
    phone,
    checked: false
  });

  nameInput.value = "";
  phoneInput.value = "";
  savePeople();
  render();
  showToast("已添加到名单");
}

function togglePerson(id) {
  people = people.map((person) =>
    person.id === id ? { ...person, checked: !person.checked } : person
  );
  savePeople();
  render();
}

function deletePerson(id) {
  const person = people.find((item) => item.id === id);
  if (!person) return;

  if (!confirm(`确定删除「${person.name}」吗？`)) return;

  people = people.filter((item) => item.id !== id);
  savePeople();
  render();
  showToast("已删除");
}

function exportData() {
  const data = JSON.stringify(people, null, 2);
  const blob = new Blob([data], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const now = new Date();
  const filename = `验票名单_${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;

  a.href = url;
  a.download = filename;
  a.click();

  URL.revokeObjectURL(url);
  showToast("已导出名单");
}

function importData(file) {
  if (!file) return;

  const reader = new FileReader();

  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!Array.isArray(parsed)) throw new Error("invalid");

      const cleanData = parsed
        .filter((item) => item && item.name && item.phone)
        .map((item, index) => ({
          id: item.id || Date.now() + index,
          name: String(item.name),
          phone: String(item.phone),
          checked: Boolean(item.checked)
        }));

      people = cleanData;
      savePeople();
      render();
      showToast("导入成功");
    } catch {
      showToast("导入失败，请选择正确的 JSON 文件");
    }

    fileInput.value = "";
  };

  reader.readAsText(file, "utf-8");
}

function clearChecked() {
  if (!confirm("确定把所有人改成未验票吗？")) return;

  people = people.map((person) => ({ ...person, checked: false }));
  savePeople();
  render();
  showToast("已清空验票状态");
}

function resetData() {
  if (!confirm("确定恢复初始名单吗？当前修改会被覆盖。")) return;

  people = defaultPeople.map((person) => ({ ...person }));
  savePeople();
  render();
  showToast("已恢复初始名单");
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("show");

  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toastEl.classList.remove("show");
  }, 1800);
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function pad(number) {
  return String(number).padStart(2, "0");
}

addBtn.addEventListener("click", addPerson);

phoneInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") addPerson();
});

nameInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") phoneInput.focus();
});

searchInput.addEventListener("input", render);

document.querySelectorAll(".filter-btn").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    filter = button.dataset.filter;
    render();
  });
});

listEl.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  const id = Number(button.dataset.id);
  const action = button.dataset.action;

  if (action === "toggle") togglePerson(id);
  if (action === "delete") deletePerson(id);
});

exportBtn.addEventListener("click", exportData);
importBtn.addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", () => importData(fileInput.files[0]));
clearCheckedBtn.addEventListener("click", clearChecked);
resetBtn.addEventListener("click", resetData);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

render();
