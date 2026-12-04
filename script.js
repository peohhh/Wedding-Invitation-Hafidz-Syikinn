/* ==========================================
   SYIKIN & HAFIDZ — WEDDING INVITATION
   JavaScript
========================================== */

/* Google Apps Script Web App URL */
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyyRe2kJVvOw1cC9Oc_GNPeIUFEn-P0dVqdeUZkzKWvOEcvuTN_m4tHxFQNP_0_ISFo/exec";

/* ELEMENTS */
const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];

const cover = $("#cover");
const invitation = $("#invitation");
const openInvitation = $("#openInvitation");

const weddingMusic = $("#weddingMusic");
const musicToggle = $("#musicToggle");
const musicLabel = $("#musicLabel");

const rsvpModal = $("#rsvpModal");
const rsvpForm = $("#rsvpForm");
const rsvpSuccess = $("#rsvpSuccess");
const formStatus = $("#formStatus");

const guestName = $("#guestName");
const attendance = $("#attendance");
const guestCount = $("#guestCount");
const guestMessage = $("#guestMessage");
const showName = $("#showName");

const guestList = $("#guestList");
const attendingCount = $("#attendingCount");

const galleryItems = $$(".gallery-item");
const galleryCounter = $("#galleryCounter");
const lightbox = $("#lightbox");
const lightboxImage = $("#lightboxImage");
const lightboxCaption = $("#lightboxCaption");

let musicPlaying = false;
let currentGalleryIndex = 0;
let slideshowTimer = null;

/* OPEN INVITATION + MUSIC */
openInvitation?.addEventListener("click", async () => {
  cover?.classList.add("is-hidden");
  invitation?.classList.remove("is-hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
  loadGuestbook();

  if (weddingMusic && !musicPlaying) {
    try {
      await weddingMusic.play();
      musicPlaying = true;
      updateMusicControl();
    } catch (error) {
      musicPlaying = false;
      updateMusicControl("TAP TO PLAY");
    }
  }
});

/* COUNTDOWN */
const weddingDate = new Date("2026-12-20T10:00:00+08:00").getTime();

function updateCountdown() {
  const distance = weddingDate - Date.now();
  const fields = {
    days: $("#days"),
    hours: $("#hours"),
    minutes: $("#minutes"),
    seconds: $("#seconds")
  };

  if (distance <= 0) {
    Object.values(fields).forEach((field) => {
      if (field) field.textContent = "00";
    });
    const heading = $(".countdown-section .script-heading");
    if (heading) heading.textContent = "Today is the special day!";
    return;
  }

  const values = {
    days: Math.floor(distance / 86400000),
    hours: Math.floor((distance % 86400000) / 3600000),
    minutes: Math.floor((distance % 3600000) / 60000),
    seconds: Math.floor((distance % 60000) / 1000)
  };

  Object.entries(values).forEach(([key, value]) => {
    if (fields[key]) fields[key].textContent = String(value).padStart(2, "0");
  });
}

updateCountdown();
setInterval(updateCountdown, 1000);

/* BACKGROUND MUSIC */
function updateMusicControl(message) {
  if (musicLabel) {
    musicLabel.textContent = message || (musicPlaying ? "PAUSE MUSIC" : "PLAY MUSIC");
  }
  if (musicToggle) {
    musicToggle.setAttribute("aria-label", musicPlaying ? "Pause music" : "Play music");
    musicToggle.textContent = musicPlaying ? "Ⅱ" : "♫";
  }
}

musicToggle?.addEventListener("click", async () => {
  if (!weddingMusic) return;

  if (musicPlaying) {
    weddingMusic.pause();
    musicPlaying = false;
    updateMusicControl();
    return;
  }

  try {
    await weddingMusic.play();
    musicPlaying = true;
    updateMusicControl();
  } catch (error) {
    updateMusicControl("MUSIC UNAVAILABLE");
  }
});

weddingMusic?.addEventListener("ended", () => {
  musicPlaying = false;
  updateMusicControl();
});

/* RSVP MODAL */
function openRsvpModal() {
  if (!rsvpModal) return;
  rsvpModal.classList.add("active");
  rsvpModal.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
  setTimeout(() => guestName?.focus(), 100);
}

function closeRsvpModal() {
  if (!rsvpModal) return;
  rsvpModal.classList.remove("active");
  rsvpModal.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");
}

$("#openRsvp")?.addEventListener("click", openRsvpModal);
$("#closeRsvp")?.addEventListener("click", closeRsvpModal);

$("#finishRsvp")?.addEventListener("click", () => {
  closeRsvpModal();
  rsvpForm?.reset();
  rsvpForm?.classList.remove("is-hidden");
  rsvpSuccess?.classList.add("is-hidden");
  if (formStatus) formStatus.textContent = "";
  if (attendance) attendance.value = "Attending";
  updateGuestCountVisibility();
});

rsvpModal?.addEventListener("click", (event) => {
  if (event.target === rsvpModal) closeRsvpModal();
});

function updateGuestCountVisibility() {
  const guestCountField = $("#guestCountField");
  if (!guestCountField || !attendance || !guestCount) return;
  const attending = attendance.value === "Attending";
  guestCountField.hidden = !attending;
  guestCount.disabled = !attending;
  if (!attending) guestCount.value = "1";
}

attendance?.addEventListener("change", updateGuestCountVisibility);
updateGuestCountVisibility();

/* GOOGLE APPS SCRIPT JSONP */
function callGoogleScript(parameters) {
  return new Promise((resolve, reject) => {
    if (!SCRIPT_URL) {
      reject(new Error("The RSVP connection has not been configured."));
      return;
    }

    const callbackName = `rsvpCallback_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const script = document.createElement("script");
    const query = new URLSearchParams({ ...parameters, callback: callbackName });
    let timeoutId;

    const cleanup = () => {
      clearTimeout(timeoutId);
      delete window[callbackName];
      script.remove();
    };

    timeoutId = setTimeout(() => {
      cleanup();
      reject(new Error("The server took too long to respond. Please try again."));
    }, 15000);

    window[callbackName] = (response) => {
      cleanup();
      resolve(response);
    };

    script.onerror = () => {
      cleanup();
      reject(new Error("Unable to connect. Please check your internet connection."));
    };

    script.src = `${SCRIPT_URL}?${query.toString()}`;
    document.body.appendChild(script);
  });
}

/* RSVP SUBMISSION */
rsvpForm?.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = guestName?.value.trim() || "";
  const attendanceValue = attendance?.value || "";
  const numberOfGuests = attendanceValue === "Attending" ? Number(guestCount?.value || 1) : 1;
  const message = guestMessage?.value.trim() || "";
  const submitButton = $('button[type="submit"]', rsvpForm);

  if (!name || !attendanceValue) {
    if (formStatus) formStatus.textContent = "Please complete the required fields.";
    return;
  }

  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "SENDING...";
  }
  if (formStatus) formStatus.textContent = "Sending your response. Please wait...";

  try {
    const result = await callGoogleScript({
      action: "submit",
      name,
      attendance: attendanceValue,
      guests: String(numberOfGuests),
      message,
      showName: showName?.checked ? "yes" : "no"
    });

    if (!result || result.success !== true) {
      throw new Error(result?.message || "Your response could not be submitted. Please try again.");
    }

    rsvpForm.classList.add("is-hidden");
    rsvpSuccess?.classList.remove("is-hidden");
    if (formStatus) formStatus.textContent = "";
    loadGuestbook();
  } catch (error) {
    if (formStatus) formStatus.textContent = error.message || "Something went wrong. Please try again.";
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = "SEND RSVP ✧";
    }
  }
});

/* GUESTBOOK */
function createGuestItem(guest) {
  const item = document.createElement("li");
  item.className = "guest-item";

  const name = document.createElement("strong");
  name.textContent = guest.name || "A Lovely Guest";

  const message = document.createElement("p");
  message.textContent = guest.message || "Congratulations to the lovely couple!";

  item.append(name, message);
  return item;
}

async function loadGuestbook() {
  if (!guestList) return;
  guestList.innerHTML = '<li class="guest-empty">Loading guest list...</li>';

  try {
    const result = await callGoogleScript({ action: "list" });
    if (!result || result.success !== true) {
      throw new Error("Unable to load the guest list.");
    }

    if (attendingCount) {
      attendingCount.textContent = Number(result.totalGuests || 0).toLocaleString();
    }

    guestList.innerHTML = "";
    const guests = Array.isArray(result.guests) ? result.guests : [];

    if (!guests.length) {
      guestList.innerHTML = '<li class="guest-empty">Guest names will appear here.</li>';
      return;
    }

    guests.forEach((guest) => guestList.appendChild(createGuestItem(guest)));
  } catch (error) {
    guestList.innerHTML = '<li class="guest-empty">Guest list is temporarily unavailable.</li>';
  }
}

/* GALLERY + LIGHTBOX */
function setGalleryIndex(index) {
  if (!galleryItems.length) return;
  currentGalleryIndex = (index + galleryItems.length) % galleryItems.length;

  const selectedImage = $("img", galleryItems[currentGalleryIndex]);
  if (!selectedImage) return;

  lightboxImage.src = selectedImage.src;
  lightboxImage.alt = selectedImage.alt || "Wedding photograph";
  const caption = `${String(currentGalleryIndex + 1).padStart(2, "0")} / ${String(galleryItems.length).padStart(2, "0")}`;
  if (lightboxCaption) lightboxCaption.textContent = caption;
  if (galleryCounter) galleryCounter.textContent = caption;
}

function openLightbox(index) {
  if (!lightbox) return;
  stopSlideshow();
  setGalleryIndex(index);
  lightbox.classList.add("active");
  lightbox.setAttribute("aria-hidden", "false");
  document.body.classList.add("lightbox-open");
}

function closeLightbox() {
  if (!lightbox) return;
  lightbox.classList.remove("active");
  lightbox.setAttribute("aria-hidden", "true");
  document.body.classList.remove("lightbox-open");
}

function nextGalleryImage() {
  setGalleryIndex(currentGalleryIndex + 1);
}

function previousGalleryImage() {
  setGalleryIndex(currentGalleryIndex - 1);
}

galleryItems.forEach((button, index) => {
  button.addEventListener("click", () => openLightbox(index));
});

$("#lightboxClose")?.addEventListener("click", closeLightbox);
$("#lightboxNext")?.addEventListener("click", nextGalleryImage);
$("#lightboxPrev")?.addEventListener("click", previousGalleryImage);

lightbox?.addEventListener("click", (event) => {
  if (event.target === lightbox) closeLightbox();
});

$("#galleryNext")?.addEventListener("click", () => {
  setGalleryIndex(currentGalleryIndex + 1);
});
$("#galleryPrev")?.addEventListener("click", () => {
  setGalleryIndex(currentGalleryIndex - 1);
});

/* SLIDESHOW */
function stopSlideshow() {
  if (slideshowTimer) clearInterval(slideshowTimer);
  slideshowTimer = null;
  const button = $("#slideshowToggle");
  if (button) button.textContent = "START SLIDESHOW";
}

function startSlideshow() {
  if (!galleryItems.length) return;
  const button = $("#slideshowToggle");
  if (button) button.textContent = "STOP SLIDESHOW";
  slideshowTimer = setInterval(() => {
    setGalleryIndex(currentGalleryIndex + 1);
  }, 3000);
}

$("#slideshowToggle")?.addEventListener("click", () => {
  if (slideshowTimer) stopSlideshow();
  else startSlideshow();
});

/* KEYBOARD ACCESSIBILITY */
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeLightbox();
    closeRsvpModal();
  }

  if (lightbox?.classList.contains("active")) {
    if (event.key === "ArrowRight") nextGalleryImage();
    if (event.key === "ArrowLeft") previousGalleryImage();
  }
});

/* INITIAL GALLERY COUNTER */
if (galleryItems.length) setGalleryIndex(0);
