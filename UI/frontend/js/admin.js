const API_URL = "http://localhost:3000/apartments";

let apartments = [];
let activity = [];

document.addEventListener("DOMContentLoaded", () => {
  const isLoggedIn = localStorage.getItem("isAdminLoggedIn");

  if (isLoggedIn !== "true") {
    window.location.href = "admin-login.html";
    return;
  }

  document.getElementById("apartment-form").addEventListener("submit", handleSaveApartment);
  document.getElementById("adminSearch").addEventListener("input", renderApartments);
  document.getElementById("availabilityFilter").addEventListener("change", renderApartments);
  document.getElementById("cityFilter").addEventListener("change", renderApartments);

  loadActivity();
  loadApartments();
});

function logoutAdmin() {
  localStorage.removeItem("isAdminLoggedIn");
  localStorage.removeItem("adminEmail");
  window.location.href = "admin-login.html";
}

function scrollToSection(id) {
  document.getElementById(id).scrollIntoView({ behavior: "smooth", block: "start" });
}

function openApartmentModal(mode = "add") {
  const modal = document.getElementById("apartmentModal");
  modal.classList.add("open");

  if (mode === "add") {
    resetForm();
    document.getElementById("modalTitle").textContent = "Add New Apartment";
    document.getElementById("saveBtn").textContent = "Save Apartment";
  }
}

function closeApartmentModal() {
  document.getElementById("apartmentModal").classList.remove("open");
}

function showMessage(message, type = "success") {
  const box = document.getElementById("apartment-message");
  box.textContent = message;
  box.className = `admin-message ${type}`;

  setTimeout(() => {
    box.textContent = "";
    box.className = "admin-message";
  }, 3500);
}

function addActivity(text) {
  const item = {
    text,
    time: new Date().toLocaleString()
  };

  activity.unshift(item);
  activity = activity.slice(0, 8);
  localStorage.setItem("adminActivity", JSON.stringify(activity));
  renderActivity();
}

function loadActivity() {
  const saved = localStorage.getItem("adminActivity");
  activity = saved ? JSON.parse(saved) : [];
  renderActivity();
}

function renderActivity() {
  const list = document.getElementById("activityList");

  if (!activity.length) {
    list.innerHTML = `
      <div class="activity-item">
        <div class="activity-dot"></div>
        <div>
          <strong>No activity yet</strong>
          <span>Start by adding or editing an apartment.</span>
        </div>
      </div>
    `;
    return;
  }

  list.innerHTML = activity.map(item => `
    <div class="activity-item">
      <div class="activity-dot"></div>
      <div>
        <strong>${escapeHtml(item.text)}</strong>
        <span>${escapeHtml(item.time)}</span>
      </div>
    </div>
  `).join("");
}

async function safeJson(response) {
  const text = await response.text();

  if (!text) return {};

  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

async function loadApartments() {
  const table = document.getElementById("adminApartmentsTable");

  table.innerHTML = `
    <tr>
      <td colspan="6" class="empty-admin">Loading apartments...</td>
    </tr>
  `;

  try {
    const response = await fetch(API_URL);
    const data = await safeJson(response);

    if (!response.ok) {
      throw new Error(data.message || "Failed to load apartments.");
    }

    apartments = Array.isArray(data) ? data : [];

    updateCityFilter();
    renderApartments();
    updateStats();
    renderCharts();
  } catch (error) {
    table.innerHTML = `
      <tr>
        <td colspan="6" class="empty-admin">
          Backend connection failed. Run <strong>npm start</strong> and make sure backend is on port 3000.
        </td>
      </tr>
    `;
    console.error(error);
  }
}

function updateCityFilter() {
  const cityFilter = document.getElementById("cityFilter");
  const currentValue = cityFilter.value;

  const cities = [...new Set(apartments.map(a => a.city).filter(Boolean))].sort();

  cityFilter.innerHTML = `<option value="all">All Cities</option>` + cities.map(city => {
    return `<option value="${escapeHtml(city)}">${escapeHtml(city)}</option>`;
  }).join("");

  cityFilter.value = cities.includes(currentValue) ? currentValue : "all";
}

function getFormData() {
  return {
    title: document.getElementById("title").value.trim(),
    city: document.getElementById("city").value.trim(),
    address: document.getElementById("address").value.trim(),
    price_per_month: Number(document.getElementById("price_per_month").value),
    bedrooms: Number(document.getElementById("bedrooms").value),
    bathrooms: Number(document.getElementById("bathrooms").value),
    size_m2: Number(document.getElementById("size_m2").value),
    image_url: document.getElementById("image_url").value.trim(),
    description: document.getElementById("description").value.trim(),
    is_available: document.getElementById("is_available").value === "true"
  };
}

function validateApartment(data) {
  if (!data.title || !data.city || !data.address || !data.description) {
    return "Please fill all required text fields.";
  }

  if (!data.price_per_month || data.price_per_month <= 0) {
    return "Price must be greater than 0.";
  }

  if (data.bedrooms < 0 || data.bathrooms < 0) {
    return "Bedrooms and bathrooms must be valid.";
  }

  if (!data.size_m2 || data.size_m2 <= 0) {
    return "Size must be greater than 0.";
  }

  return null;
}

async function handleSaveApartment(e) {
  e.preventDefault();

  const id = document.getElementById("apartment-id").value;
  const data = getFormData();
  const error = validateApartment(data);

  if (error) {
    showMessage(error, "error");
    return;
  }

  try {
    const url = id ? `${API_URL}/${id}` : API_URL;
    const method = id ? "PUT" : "POST";

    const response = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(data)
    });

    const result = await safeJson(response);

    if (!response.ok) {
      throw new Error(result.message || "Failed to save apartment.");
    }

    if (id) {
      addActivity(`Updated apartment: ${data.title}`);
      showMessage("Apartment updated successfully. Public page is updated too.", "success");
    } else {
      addActivity(`Added apartment: ${data.title}`);
      showMessage("Apartment added successfully. It now appears in public listings.", "success");
    }

    closeApartmentModal();
    resetForm();
    await loadApartments();
  } catch (error) {
    showMessage(error.message || "Something went wrong.", "error");
    console.error(error);
  }
}

function renderApartments() {
  const table = document.getElementById("adminApartmentsTable");
  const search = document.getElementById("adminSearch").value.toLowerCase();
  const availability = document.getElementById("availabilityFilter").value;
  const city = document.getElementById("cityFilter").value;

  let filtered = [...apartments];

  if (search) {
    filtered = filtered.filter(apt => {
      return (
        String(apt.title || "").toLowerCase().includes(search) ||
        String(apt.city || "").toLowerCase().includes(search) ||
        String(apt.address || "").toLowerCase().includes(search)
      );
    });
  }

  if (availability === "available") {
    filtered = filtered.filter(apt => apt.is_available === true);
  }

  if (availability === "unavailable") {
    filtered = filtered.filter(apt => apt.is_available === false);
  }

  if (city !== "all") {
    filtered = filtered.filter(apt => apt.city === city);
  }

  if (!filtered.length) {
    table.innerHTML = `
      <tr>
        <td colspan="6" class="empty-admin">No apartments found.</td>
      </tr>
    `;
    return;
  }

  table.innerHTML = filtered.map(apt => {
    const image = apt.image_url || "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=400&q=80";
    const available = apt.is_available === true;

    return `
      <tr>
        <td>
          <div class="apt-mini">
            <img class="apt-thumb" src="${escapeHtml(image)}" alt="Apartment">
            <div>
              <h4>${escapeHtml(apt.title || "Untitled Apartment")}</h4>
              <span>${escapeHtml(apt.address || "No address")}</span>
            </div>
          </div>
        </td>

        <td>${escapeHtml(apt.city || "-")}</td>
        <td><strong>€${Number(apt.price_per_month || 0)}</strong>/mo</td>
        <td>${Number(apt.size_m2 || 0)} m²</td>

        <td>
          <span class="status-pill ${available ? "available" : "unavailable"}">
            ${available ? "Available" : "Unavailable"}
          </span>
        </td>

        <td>
          <div class="table-actions">
            <button class="icon-btn edit" onclick="editApartment(${apt.id})">Edit</button>
            <button class="icon-btn toggle" onclick="toggleAvailability(${apt.id})">
              ${available ? "Hide" : "Show"}
            </button>
            <button class="icon-btn delete" onclick="deleteApartment(${apt.id})">Delete</button>
          </div>
        </td>
      </tr>
    `;
  }).join("");
}

function editApartment(id) {
  const apt = apartments.find(item => Number(item.id) === Number(id));

  if (!apt) {
    showMessage("Apartment not found.", "error");
    return;
  }

  document.getElementById("apartment-id").value = apt.id;
  document.getElementById("title").value = apt.title || "";
  document.getElementById("city").value = apt.city || "";
  document.getElementById("address").value = apt.address || "";
  document.getElementById("price_per_month").value = apt.price_per_month || "";
  document.getElementById("bedrooms").value = apt.bedrooms || "";
  document.getElementById("bathrooms").value = apt.bathrooms || "";
  document.getElementById("size_m2").value = apt.size_m2 || "";
  document.getElementById("image_url").value = apt.image_url || "";
  document.getElementById("description").value = apt.description || "";
  document.getElementById("is_available").value = apt.is_available === true ? "true" : "false";

  document.getElementById("modalTitle").textContent = "Update Apartment";
  document.getElementById("saveBtn").textContent = "Update Apartment";

  document.getElementById("apartmentModal").classList.add("open");
}

async function toggleAvailability(id) {
  const apt = apartments.find(item => Number(item.id) === Number(id));

  if (!apt) {
    showMessage("Apartment not found.", "error");
    return;
  }

  const updatedData = {
    ...apt,
    is_available: !apt.is_available
  };

  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(updatedData)
    });

    const result = await safeJson(response);

    if (!response.ok) {
      throw new Error(result.message || "Failed to update availability.");
    }

    addActivity(`${updatedData.is_available ? "Showed" : "Hid"} apartment: ${apt.title}`);
    showMessage("Availability updated successfully.", "success");

    await loadApartments();
  } catch (error) {
    showMessage(error.message || "Failed to update availability.", "error");
    console.error(error);
  }
}

async function deleteApartment(id) {
  const apt = apartments.find(item => Number(item.id) === Number(id));
  const title = apt ? apt.title : "apartment";

  const confirmed = confirm(`Are you sure you want to delete "${title}"?`);

  if (!confirmed) return;

  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: "DELETE"
    });

    const result = await safeJson(response);

    if (!response.ok) {
      throw new Error(result.message || "Failed to delete apartment.");
    }

    addActivity(`Deleted apartment: ${title}`);
    showMessage("Apartment deleted successfully. Public page is updated too.", "success");

    await loadApartments();
  } catch (error) {
    showMessage(error.message || "Failed to delete apartment.", "error");
    console.error(error);
  }
}

function resetForm() {
  const form = document.getElementById("apartment-form");
  form.reset();

  document.getElementById("apartment-id").value = "";
  document.getElementById("is_available").value = "true";
  document.getElementById("modalTitle").textContent = "Add New Apartment";
  document.getElementById("saveBtn").textContent = "Save Apartment";
}

function updateStats() {
  const total = apartments.length;
  const available = apartments.filter(a => a.is_available === true).length;
  const unavailable = total - available;

  const totalPrice = apartments.reduce((sum, apt) => {
    return sum + Number(apt.price_per_month || 0);
  }, 0);

  const avg = total ? Math.round(totalPrice / total) : 0;

  document.getElementById("totalApartments").textContent = total;
  document.getElementById("availableApartments").textContent = available;
  document.getElementById("unavailableApartments").textContent = unavailable;
  document.getElementById("averagePrice").textContent = `€${avg}`;
}

function renderCharts() {
  renderCityChart();
  renderPriceChart();
}

function renderCityChart() {
  const chart = document.getElementById("cityChart");
  const counts = {};

  apartments.forEach(apt => {
    const city = apt.city || "Unknown";
    counts[city] = (counts[city] || 0) + 1;
  });

  const entries = Object.entries(counts);

  if (!entries.length) {
    chart.innerHTML = `<p>No city data available.</p>`;
    return;
  }

  const max = Math.max(...entries.map(item => item[1]), 1);

  chart.innerHTML = entries.map(([city, count]) => {
    const width = (count / max) * 100;

    return `
      <div class="bar-row">
        <span>${escapeHtml(city)}</span>
        <div class="bar-track">
          <div class="bar-fill" style="width:${width}%"></div>
        </div>
        <strong>${count}</strong>
      </div>
    `;
  }).join("");
}

function renderPriceChart() {
  const chart = document.getElementById("priceChart");

  const categories = {
    "€0-200": 0,
    "€201-400": 0,
    "€401-700": 0,
    "€700+": 0
  };

  apartments.forEach(apt => {
    const price = Number(apt.price_per_month || 0);

    if (price <= 200) categories["€0-200"]++;
    else if (price <= 400) categories["€201-400"]++;
    else if (price <= 700) categories["€401-700"]++;
    else categories["€700+"]++;
  });

  const entries = Object.entries(categories);
  const max = Math.max(...entries.map(item => item[1]), 1);

  chart.innerHTML = entries.map(([range, count]) => {
    const width = (count / max) * 100;

    return `
      <div class="bar-row">
        <span>${range}</span>
        <div class="bar-track">
          <div class="bar-fill" style="width:${width}%"></div>
        </div>
        <strong>${count}</strong>
      </div>
    `;
  }).join("");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}