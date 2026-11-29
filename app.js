
const grid = document.getElementById("file-grid");
const searchInput = document.getElementById("search");
const categorySelect = document.getElementById("category");
const statusEl = document.getElementById("status");
const emptyEl = document.getElementById("empty");

const uploadModal = document.getElementById("upload-modal");
const uploadForm = document.getElementById("upload-form");
const uploadMessage = document.getElementById("upload-message");
const uploadButton = document.getElementById("submit-upload");
const uploadPassword = document.getElementById("upload-password");

let allFiles = [];

// We'll add the real Cloudflare Worker URL after deployment.
const UPLOAD_API_URL = "PASTE_CLOUDFLARE_WORKER_URL_HERE";

// Maximum upload size: 4 MB.
const MAX_FILE_SIZE = 4 * 1024 * 1024;

document.getElementById("year").textContent = new Date().getFullYear();

function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);
}

function safeUrl(value) {
  const url = String(value ?? "").trim();

  if (
    /^https?:\/\//i.test(url) ||
    url.startsWith("/") ||
    url.startsWith("./") ||
    url.startsWith("files/")
  ) {
    return safeText(url);
  }

  return "#";
}

function fileCard(file) {
  const isLink =
    file.type === "link" ||
    /^https?:\/\//i.test(file.url || "");

  const href = safeUrl(file.url);
  const icon = isLink ? "LINK" : (file.type === "pdf" ? "PDF" : "FILE");

  const tags = [file.category, file.size]
    .filter(Boolean)
    .map(tag => `<span class="tag">${safeText(tag)}</span>`)
    .join("");

  return `
    <article class="file-card">
      <div class="file-icon ${isLink ? "link" : ""}">${icon}</div>

      <div class="file-info">
        <h3>${safeText(file.name)}</h3>
        <p>${safeText(file.description || "Shared by GOKZ.")}</p>
        <div class="file-tags">${tags}</div>
      </div>

      <a
        class="file-action"
        href="${href}"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="${isLink ? "Open" : "Download"} ${safeText(file.name)}"
      >${isLink ? "↗" : "↓"}</a>
    </article>
  `;
}

function render() {
  const q = searchInput.value.trim().toLowerCase();
  const cat = categorySelect.value;

  const filtered = allFiles.filter(file => {
    const searchable = [
      file.name,
      file.description,
      file.category,
      ...(file.tags || [])
    ].join(" ").toLowerCase();

    return searchable.includes(q) &&
      (cat === "all" || file.category === cat);
  });

  grid.innerHTML = filtered.map(fileCard).join("");

  emptyEl.classList.toggle("hidden", filtered.length !== 0);

  statusEl.textContent =
    `${filtered.length} item${filtered.length === 1 ? "" : "s"} shown`;
}

async function loadLibrary() {
  try {
    const response = await fetch(`files.json?v=${Date.now()}`, {
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error("Could not load files.json");
    }

    const data = await response.json();

    allFiles = Array.isArray(data.files) ? data.files : [];

    const categories = [
      ...new Set(allFiles.map(f => f.category).filter(Boolean))
    ].sort();

    categorySelect.innerHTML =
      '<option value="all">ALL CATEGORIES</option>' +
      categories.map(c =>
        `<option value="${safeText(c)}">${safeText(c)}</option>`
      ).join("");

    document.getElementById("file-count").textContent =
      `${allFiles.length} ${allFiles.length === 1 ? "ITEM" : "ITEMS"} AVAILABLE`;

    render();

  } catch (error) {
    statusEl.textContent =
      "Library could not be loaded. Please try again later.";

    document.getElementById("file-count").textContent =
      "LIBRARY UNAVAILABLE";

    console.error(error);
  }
}

// SEARCH AND CATEGORY FILTERS
searchInput.addEventListener("input", render);
categorySelect.addEventListener("change", render);

// OPEN UPLOAD WINDOW
document.getElementById("open-upload").addEventListener("click", () => {
  uploadModal.classList.remove("hidden");
  uploadMessage.textContent = "";
});

// CLOSE UPLOAD WINDOW
function closeUpload() {
  uploadModal.classList.add("hidden");
  uploadPassword.value = "";
}

document.getElementById("close-upload").addEventListener("click", closeUpload);
document.getElementById("cancel-upload").addEventListener("click", closeUpload);

uploadModal.addEventListener("click", event => {
  if (event.target === uploadModal) {
    closeUpload();
  }
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !uploadModal.classList.contains("hidden")) {
    closeUpload();
  }
});

// UPLOAD FILE
uploadForm.addEventListener("submit", async event => {
  event.preventDefault();

  const fileInput = document.getElementById("upload-file");
  const file = fileInput.files[0];

  const name = document.getElementById("upload-name").value.trim();
  const description = document.getElementById("upload-description").value.trim();
  const category = document.getElementById("upload-category").value;
  const password = uploadPassword.value;

  if (!file) {
    uploadMessage.textContent = "Please select a file.";
    return;
  }

  if (file.size > MAX_FILE_SIZE) {
    uploadMessage.textContent = "File size must be 4 MB or less.";
    return;
  }

  if (UPLOAD_API_URL === "PASTE_CLOUDFLARE_WORKER_URL_HERE") {
    uploadMessage.textContent =
      "Upload service is not connected yet. Please try again later.";
    return;
  }

  const formData = new FormData();

  formData.append("file", file);
  formData.append("name", name);
  formData.append("description", description);
  formData.append("category", category);

  uploadButton.disabled = true;
  uploadButton.textContent = "UPLOADING...";
  uploadMessage.textContent = "Connecting to the archive...";

  try {
    const response = await fetch(UPLOAD_API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${password}`
      },
      body: formData
    });

    let result = {};

    try {
      result = await response.json();
    } catch {
      result = {};
    }

    if (!response.ok) {
      throw new Error(result.error || "Upload failed. Please try again.");
    }

    uploadMessage.textContent =
      result.message || "File successfully added to the archive!";

    uploadForm.reset();

    await loadLibrary();

    // Close the modal after a successful upload.
    setTimeout(closeUpload, 1500);

  } catch (error) {
    uploadMessage.textContent =
      error.message || "Something went wrong. Please try again.";

    console.error("Upload error:", error);

  } finally {
    uploadButton.disabled = false;
    uploadButton.textContent = "UPLOAD FILE ↗";
  }
});

// INITIALIZE ARCHIVE
loadLibrary();
