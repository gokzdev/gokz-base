
const grid = document.getElementById("file-grid");
const searchInput = document.getElementById("search");
const categorySelect = document.getElementById("category");
const statusEl = document.getElementById("status");
const emptyEl = document.getElementById("empty");
let allFiles = [];

// Maximum upload size: 25 MB
const MAX_FILE_SIZE = 25 * 1024 * 1024;

document.getElementById("year").textContent = new Date().getFullYear();

function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[c]);
}

function fileCard(file) {
  const isLink = file.type === "link" || /^https?:\/\//i.test(file.url || "");
  const href = safeText(file.url || "#");
  const icon = isLink ? "LINK" : (file.type === "pdf" ? "PDF" : "FILE");
  const tags = [file.category, file.size].filter(Boolean)
    .map(tag => `<span class="tag">${safeText(tag)}</span>`).join("");
  return `<article class="file-card">
    <div class="file-icon ${isLink ? "link" : ""}">${icon}</div>
    <div class="file-info">
      <h3>${safeText(file.name)}</h3>
      <p>${safeText(file.description || "Shared by GOKZ.")}</p>
      <div class="file-tags">${tags}</div>
    </div>
    <a class="file-action" href="${href}" target="_blank" rel="noopener noreferrer" aria-label="${isLink ? "Open" : "Download"} ${safeText(file.name)}">${isLink ? "↗" : "↓"}</a>
  </article>`;
}

function render() {
  const q = searchInput.value.trim().toLowerCase();
  const cat = categorySelect.value;
  const filtered = allFiles.filter(file => {
    const searchable = [file.name, file.description, file.category, ...(file.tags || [])].join(" ").toLowerCase();
    return searchable.includes(q) && (cat === "all" || file.category === cat);
  });
  grid.innerHTML = filtered.map(fileCard).join("");
  emptyEl.classList.toggle("hidden", filtered.length !== 0);
  statusEl.textContent = `${filtered.length} item${filtered.length === 1 ? "" : "s"} shown`;
}

async function loadLibrary() {
  try {
    const response = await fetch(`files.json?v=${Date.now()}`, {cache:"no-store"});
    if (!response.ok) throw new Error("Could not load files.json");
    const data = await response.json();
    allFiles = Array.isArray(data.files) ? data.files : [];
    const categories = [...new Set(allFiles.map(f => f.category).filter(Boolean))].sort();
    categorySelect.innerHTML = '<option value="all">All categories</option>' +
      categories.map(c => `<option value="${safeText(c)}">${safeText(c)}</option>`).join("");
    document.getElementById("file-count").textContent =
      `${allFiles.length} ${allFiles.length === 1 ? "ITEM" : "ITEMS"} AVAILABLE`;
    render();
  } catch (error) {
    statusEl.textContent = "Library could not be loaded. Please try again later.";
    document.getElementById("file-count").textContent = "LIBRARY UNAVAILABLE";
    console.error(error);
  }
}
searchInput.addEventListener("input", render);
categorySelect.addEventListener("change", render);
loadLibrary();
