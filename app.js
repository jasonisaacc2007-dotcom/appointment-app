const STORAGE_KEY = "hospitalFrontdeskWeb";
const STATUS_VALUES = ["SCHEDULED", "IN_CONSULTATION", "COMPLETED", "CANCELLED"];

const seedUsers = [
  { id: "D-101", username: "dr.smith", password: "password123", role: "DOCTOR", fullName: "Dr. Elena Smith", info: "Cardiology" },
  { id: "D-102", username: "dr.patel", password: "password123", role: "DOCTOR", fullName: "Dr. Raj Patel", info: "General Medicine" },
  { id: "P-201", username: "alice", password: "password123", role: "PATIENT", fullName: "Alice Johnson", info: "DOB: 1995-04-12" },
  { id: "P-202", username: "bob", password: "password123", role: "PATIENT", fullName: "Bob Williams", info: "DOB: 1988-09-23" }
];

const seedAppointments = [
  { id: "APT-1001", patientId: "P-201", patientName: "Alice Johnson", doctorId: "D-101", doctorName: "Dr. Elena Smith", slot: "2026-12-14 10:00", reason: "Routine blood pressure & ECG check", status: "SCHEDULED", notes: "" },
  { id: "APT-1002", patientId: "P-202", patientName: "Bob Williams", doctorId: "D-102", doctorName: "Dr. Raj Patel", slot: "2026-12-14 11:30", reason: "Seasonal fever and throat pain", status: "SCHEDULED", notes: "" }
];

let state = loadState();
let activeRole = "PATIENT";
let currentUser = null;
let selectedAppointmentId = null;

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }
  return { users: seedUsers.map(user => ({ ...user })), appointments: seedAppointments.map(appointment => ({ ...appointment })) };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2600);
}

function setView(viewId) {
  document.getElementById("loginView").hidden = viewId !== "login";
  document.getElementById("patientView").hidden = viewId !== "patient";
  document.getElementById("doctorView").hidden = viewId !== "doctor";
}

document.querySelectorAll(".portal-tab").forEach(button => {
  button.addEventListener("click", () => {
    activeRole = button.dataset.role;
    document.querySelectorAll(".portal-tab").forEach(tab => tab.classList.toggle("active", tab === button));
    document.getElementById("loginTitle").textContent = activeRole === "PATIENT" ? "Patient Login" : "Doctor Login";
    document.getElementById("registerButton").hidden = activeRole !== "PATIENT";
    document.getElementById("demoHint").textContent = activeRole === "PATIENT"
      ? "Demo: alice / password123"
      : "Demo: dr.smith / password123";
    document.getElementById("loginError").textContent = "";
  });
});

document.getElementById("demoHint").textContent = "Demo: alice / password123";

document.getElementById("loginForm").addEventListener("submit", event => {
  event.preventDefault();
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value;
  const user = state.users.find(candidate =>
    candidate.role === activeRole &&
    candidate.username.toLowerCase() === username.toLowerCase() &&
    candidate.password === password
  );

  if (!user) {
    document.getElementById("loginError").textContent = `Invalid ${activeRole.toLowerCase()} credentials.`;
    return;
  }

  currentUser = user;
  document.getElementById("loginError").textContent = "";
  event.currentTarget.reset();
  if (activeRole === "PATIENT") openPatientDashboard();
  else openDoctorDashboard();
});

const registerModal = document.getElementById("registerModal");
document.getElementById("registerButton").addEventListener("click", () => {
  registerModal.classList.add("open");
  registerModal.setAttribute("aria-hidden", "false");
});

document.getElementById("closeRegister").addEventListener("click", closeRegister);
registerModal.addEventListener("click", event => {
  if (event.target === registerModal) closeRegister();
});

function closeRegister() {
  registerModal.classList.remove("open");
  registerModal.setAttribute("aria-hidden", "true");
  document.getElementById("registerError").textContent = "";
}

document.getElementById("registerForm").addEventListener("submit", event => {
  event.preventDefault();
  const fullName = document.getElementById("registerName").value.trim();
  const username = document.getElementById("registerUsername").value.trim();
  const password = document.getElementById("registerPassword").value;
  const info = document.getElementById("registerInfo").value.trim();

  if (!fullName || !username || !password) {
    document.getElementById("registerError").textContent = "Name, username, and password are required.";
    return;
  }
  if (state.users.some(user => user.username.toLowerCase() === username.toLowerCase())) {
    document.getElementById("registerError").textContent = "Username already exists.";
    return;
  }

  const id = `P-${200 + state.users.length + 1}`;
  state.users.push({ id, username, password, role: "PATIENT", fullName, info: info || "New patient" });
  saveState();
  event.currentTarget.reset();
  closeRegister();
  showToast("Patient account created. You can sign in now.");
});

function openPatientDashboard() {
  setView("patient");
  document.getElementById("patientWelcome").textContent =
    `${currentUser.fullName} (${currentUser.id})`;

  const doctorSelect = document.getElementById("doctorSelect");
  doctorSelect.innerHTML = state.users
    .filter(user => user.role === "DOCTOR")
    .map(user => `<option value="${user.id}">${escapeHtml(user.fullName)} (${escapeHtml(user.info)})</option>`)
    .join("");

  const now = new Date(Date.now() + 24 * 60 * 60 * 1000);
  document.getElementById("slotInput").value = toLocalInputValue(now);
  renderPatientAppointments();
}

function toLocalInputValue(date) {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function formatSlot(slot) {
  if (!slot) return "";
  return slot.replace("T", " ");
}

function statusHtml(status) {
  return `<span class="status status-${status}">${escapeHtml(status)}</span>`;
}

function renderPatientAppointments() {
  const appointments = state.appointments.filter(appointment => appointment.patientId === currentUser.id);
  document.getElementById("patientCount").textContent = `${appointments.length} appointment${appointments.length === 1 ? "" : "s"}`;
  document.getElementById("patientAppointments").innerHTML = appointments.map(appointment => `
    <tr>
      <td>${escapeHtml(appointment.id)}</td>
      <td>${escapeHtml(appointment.doctorName)}</td>
      <td>${escapeHtml(formatSlot(appointment.slot))}</td>
      <td>${escapeHtml(appointment.reason)}</td>
      <td>${statusHtml(appointment.status)}</td>
      <td>${escapeHtml(appointment.notes || "—")}</td>
      <td><button class="cancel-button" type="button" data-cancel="${appointment.id}"
        ${appointment.status === "COMPLETED" || appointment.status === "CANCELLED" ? "disabled" : ""}>Cancel</button></td>
    </tr>
  `).join("") || `<tr><td colspan="7">No appointments yet.</td></tr>`;

  document.querySelectorAll("[data-cancel]").forEach(button => {
    button.addEventListener("click", () => cancelAppointment(button.dataset.cancel));
  });
}

document.getElementById("bookingForm").addEventListener("submit", event => {
  event.preventDefault();
  const doctorId = document.getElementById("doctorSelect").value;
  const slotValue = document.getElementById("slotInput").value;
  const reason = document.getElementById("reasonInput").value.trim();
  if (!doctorId || !slotValue || !reason) {
    showToast("Please select a doctor, time slot, and reason.");
    return;
  }

  const slot = slotValue.replace("T", " ");
  const doctor = state.users.find(user => user.id === doctorId);
  const slotTaken = state.appointments.some(appointment =>
    appointment.doctorId === doctorId &&
    appointment.slot.replace("T", " ").startsWith(slot) &&
    appointment.status !== "CANCELLED"
  );
  if (slotTaken) {
    showToast(`That time slot is already booked for ${doctor.fullName}.`);
    return;
  }

  state.appointments.push({
    id: `APT-${1000 + state.appointments.length + 1}`,
    patientId: currentUser.id,
    patientName: currentUser.fullName,
    doctorId,
    doctorName: doctor.fullName,
    slot,
    reason,
    status: "SCHEDULED",
    notes: ""
  });
  saveState();
  document.getElementById("reasonInput").value = "";
  renderPatientAppointments();
  showToast("Appointment booked successfully.");
});

function cancelAppointment(appointmentId) {
  const appointment = state.appointments.find(item => item.id === appointmentId);
  if (!appointment) return;
  if (appointment.status === "COMPLETED" || appointment.status === "CANCELLED") {
    showToast(`Cannot cancel an appointment that is already ${appointment.status}.`);
    return;
  }
  appointment.status = "CANCELLED";
  saveState();
  renderPatientAppointments();
  showToast("Appointment cancelled.");
}

function openDoctorDashboard() {
  setView("doctor");
  document.getElementById("doctorWelcome").textContent =
    `${currentUser.fullName} (${currentUser.info})`;
  selectedAppointmentId = null;
  document.getElementById("selectedAppointment").textContent = "Select an appointment";
  document.getElementById("clinicalNotes").value = "";
  document.getElementById("saveAppointment").disabled = true;
  renderDoctorAppointments();
}

function renderDoctorAppointments() {
  const filter = document.getElementById("statusFilter").value;
  const appointments = state.appointments.filter(appointment =>
    appointment.doctorId === currentUser.id &&
    (filter === "ALL" || appointment.status === filter)
  );

  document.getElementById("doctorCount").textContent =
    `${appointments.length} appointment${appointments.length === 1 ? "" : "s"}`;
  document.getElementById("doctorAppointments").innerHTML = appointments.map(appointment => `
    <tr data-appointment-row="${appointment.id}" class="${appointment.id === selectedAppointmentId ? "selected" : ""}">
      <td>${escapeHtml(appointment.id)}</td>
      <td>${escapeHtml(appointment.patientName)}</td>
      <td>${escapeHtml(formatSlot(appointment.slot))}</td>
      <td>${escapeHtml(appointment.reason)}</td>
      <td>${statusHtml(appointment.status)}</td>
      <td>${escapeHtml(appointment.notes || "—")}</td>
    </tr>
  `).join("") || `<tr><td colspan="6">No appointments match this filter.</td></tr>`;

  document.querySelectorAll("[data-appointment-row]").forEach(row => {
    row.addEventListener("click", () => selectAppointment(row.dataset.appointmentRow));
  });

  if (selectedAppointmentId && !appointments.some(item => item.id === selectedAppointmentId)) {
    selectedAppointmentId = null;
    document.getElementById("selectedAppointment").textContent = "Select an appointment";
    document.getElementById("clinicalNotes").value = "";
    document.getElementById("saveAppointment").disabled = true;
  }
}

function selectAppointment(appointmentId) {
  selectedAppointmentId = appointmentId;
  const appointment = state.appointments.find(item => item.id === appointmentId);
  if (!appointment) return;

  document.querySelectorAll("[data-appointment-row]").forEach(row =>
    row.classList.toggle("selected", row.dataset.appointmentRow === appointmentId)
  );
  document.getElementById("selectedAppointment").textContent =
    `${appointment.id} - ${appointment.patientName}`;
  document.getElementById("appointmentStatus").value = appointment.status;
  document.getElementById("clinicalNotes").value = appointment.notes || "";
  document.getElementById("saveAppointment").disabled = false;
}

document.getElementById("statusFilter").addEventListener("change", renderDoctorAppointments);

document.getElementById("saveAppointment").addEventListener("click", () => {
  if (!selectedAppointmentId) {
    showToast("Select an appointment row first.");
    return;
  }
  const appointment = state.appointments.find(item => item.id === selectedAppointmentId);
  if (!appointment) return;
  appointment.status = document.getElementById("appointmentStatus").value;
  appointment.notes = document.getElementById("clinicalNotes").value.trim();
  saveState();
  renderDoctorAppointments();
  showToast("Appointment updated.");
});

document.querySelectorAll("[data-logout]").forEach(button => {
  button.addEventListener("click", () => {
    currentUser = null;
    selectedAppointmentId = null;
    setView("login");
  });
});
