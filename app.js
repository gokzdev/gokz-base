
const grid = document.getElementById("file-grid");
const searchInput = document.getElementById("search");
const categorySelect = document.getElementById("category");
const statusEl = document.getElementById("status");
const emptyEl = document.getElementById("empty");

const uploadModal = document.getElementById("upload-modal");
const uploadForm = document.getElementById("upload-form");
const uploadMessage = document.getElementById("upload-message");
const submitUpload = document.getElementById("submit-upload");

const WORKER_URL = "https://gokz-base-upload.gokzhere07.workers.dev";
const MAX_FILE_SIZE = 5 * 1024 * 1024;

let allFiles = [];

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

function fileCard(file) {
  const isLink = file.type === "link" || /^https?:\/\//i.test(file.url || "");
  const href = safeText(file.url || "#");
  const icon = isLink ? "LINK" : (file.type === "pdf" ? "PDF" : "FILE");

  const tags = [file.category, file.size]
    .filter(Boolean)
    .map(tag => `<span class="tag">${safeText(tag)}</span>`)
    .join("");

  return `<article class="file-card">
    <div class="file-icon ${isLink ? "link" : ""}">${icon}</div>
    <div class="file-info">
      <h3>${safeText(file.name)}</h3>
      <p>${safeText(file.description || "Shared by GOKZ.")}</p>
      <div class="file-tags">${tags}</div>
    </div>
    <a class="file-action" href="${href}" target="_blank"
       rel="noopener noreferrer"
       aria-label="${isLink ? "Open" : "Download"} ${safeText(file.name)}">
       ${isLink ? "↗" : "↓"}
    </a>
  </article>`;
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

    if (!response.ok) throw new Error("Could not load files.json");

    const data = await response.json();
    allFiles = Array.isArray(data.files) ? data.files : [];

    const categories = [
      ...new Set(allFiles.map(f => f.category).filter(Boolean))
    ].sort();

    categorySelect.innerHTML =
      '<option value="all">All categories</option>' +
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

// UPLOAD MODAL CONTROLS
function openUploadModal() {
  uploadModal.classList.add("active");
  uploadMessage.textContent = "";
  uploadMessage.style.color = "";
}

function closeUploadModal() {
  if (submitUpload.disabled) return;
  uploadModal.classList.remove("active");
}

document.getElementById("open-upload")
  .addEventListener("click", openUploadModal);

document.getElementById("close-upload")
  .addEventListener("click", closeUploadModal);

document.getElementById("cancel-upload")
  .addEventListener("click", closeUploadModal);

// CONVERT FILE TO BASE64
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const result = String(reader.result);
      const base64 = result.split(",")[1];

      if (!base64) {
        reject(new Error("Could not read the selected file."));
        return;
      }

      resolve(base64);
    };

    reader.onerror = () => reject(new Error("File reading failed."));
    reader.readAsDataURL(file);
  });
}

// UPLOAD FORM
uploadForm.addEventListener("submit", async event => {
  event.preventDefault();

  const name = document.getElementById("upload-name").value.trim();
  const description =
    document.getElementById("upload-description").value.trim();
  const category = document.getElementById("upload-category").value;
  const fileInput = document.getElementById("upload-file");
  const password = document.getElementById("upload-password").value;
  const file = fileInput.files[0];

  uploadMessage.textContent = "";
  uploadMessage.style.color = "";

  if (!name || !category || !password) {
    uploadMessage.textContent = "Please complete all required fields.";
    return;
  }

  if (!file) {
    uploadMessage.textContent = "Please select a file.";
    return;
  }

  if (file.size === 0) {
    uploadMessage.textContent = "The selected file is empty.";
    return;
  }

  if (file.size > MAX_FILE_SIZE) {
    uploadMessage.textContent = "Maximum file size is 5 MB.";
    return;
  }

  const allowedExtensions =
    /\.(pdf|doc|docx|ppt|pptx|txt|zip|png|jpg|jpeg)$/i;

  if (!allowedExtensions.test(file.name)) {
    uploadMessage.textContent = "This file type is not supported.";
    return;
  }

  submitUpload.disabled = true;
  submitUpload.textContent = "UPLOADING...";
  uploadMessage.textContent = "Preparing your file. Please wait...";

  try {
    const fileData = await fileToBase64(file);

    uploadMessage.textContent =
      "Sending file to GOKZ SERVER... Please wait.";

    const response = await fetch(`${WORKER_URL}/upload`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        password,
        name,
        description,
        category,
        fileName: file.name,
        fileType: file.type || "application/octet-stream",
        fileSize: file.size,
        fileData
      })
    });

    let result;

    try {
      result = await response.json();
    } catch {
      throw new Error(
        `Server returned an invalid response. HTTP ${response.status}`
      );
    }

    if (!response.ok) {
      const errorMessage = result.error || "Upload failed.";
      const errorDetails = result.details
        ? ` | Details: ${result.details}`
        : "";

      throw new Error(
        `${errorMessage}${errorDetails} (HTTP ${response.status})`
      );
    }

    uploadMessage.textContent =
      "SUCCESS! File uploaded to the archive.";

    uploadMessage.style.color = "#8bd69b";

    uploadForm.reset();

    await loadLibrary();

    setTimeout(() => {
      uploadModal.classList.remove("active");
      uploadMessage.textContent = "";
      uploadMessage.style.color = "";
    }, 1800);

  } catch (error) {
    console.error("Upload error:", error);

    uploadMessage.textContent =
      error.message || "Upload failed. Please try again.";

    uploadMessage.style.color = "#e58b76";

  } finally {
    submitUpload.disabled = false;
    submitUpload.textContent = "UPLOAD FILE ↗";
  }
});

searchInput.addEventListener("input", render);
categorySelect.addEventListener("change", render);

loadLibrary();
