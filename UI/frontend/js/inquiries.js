document.addEventListener("DOMContentLoaded", () => {
  const inquiryForm = document.getElementById("inquiryForm");
  const messageBox = document.getElementById("messageBox");

  function showMessage(message, type = "error") {
    if (!messageBox) return;

    messageBox.textContent = message;
    messageBox.className = type;
    messageBox.style.display = "block";
  }

  if (!inquiryForm) {
    console.log("Inquiry form not found");
    return;
  }

  inquiryForm.addEventListener("submit", async function (e) {
    e.preventDefault();

    const fullName = document.getElementById("fullName").value.trim();
    const email = document.getElementById("email").value.trim();
    const message = document.getElementById("message").value.trim();

    if (!fullName || !email || !message) {
      showMessage("Please fill in all fields.", "error");
      return;
    }

    try {
      const response = await fetch("http://localhost:5000/api/inquiries", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          fullName: fullName,
          email: email,
          message: message
        })
      });

      const text = await response.text();

      let data = {};
      if (text) {
        data = JSON.parse(text);
      }

      if (!response.ok) {
        throw new Error(data.message || "Failed to send inquiry.");
      }

      showMessage(data.message || "Inquiry sent successfully!", "success");
      inquiryForm.reset();

    } catch (error) {
      showMessage(error.message || "Something went wrong. Please try again.", "error");
    }
  });
});