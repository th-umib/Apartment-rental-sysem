document.addEventListener("DOMContentLoaded", () => {
  const loginForm = document.getElementById("loginForm");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const loginMessage = document.getElementById("loginMessage");

  function showMessage(message, type) {
    if (!loginMessage) return;

    loginMessage.textContent = message;
    loginMessage.className = "admin-login-message " + type;
    loginMessage.style.display = "block";
  }

  if (!loginForm) {
    console.log("Login form not found");
    return;
  }

  loginForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();

    const adminEmail = "tringa.hyseni@umib.net";
    const adminPassword = "12345678";

    if (!email || !password) {
      showMessage("Please fill in both email and password.", "error");
      return;
    }

    if (email === adminEmail && password === adminPassword) {
      showMessage("Login successful! Redirecting to dashboard...", "success");

      localStorage.setItem("isAdminLoggedIn", "true");
      localStorage.setItem("adminEmail", email);

      setTimeout(() => {
        window.location.href = "admin.html";
      }, 900);
    } else {
      showMessage("Invalid email or password. Please try again.", "error");
    }
  });
});