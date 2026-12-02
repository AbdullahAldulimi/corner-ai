
const video = document.getElementById("camera");
const timer = document.getElementById("timer");
const feedback = document.getElementById("feedback");

let stream = null;
let interval = null;
let remaining = 180;

function speak(message) {
    feedback.textContent = message;

    if ("speechSynthesis" in window) {
        speechSynthesis.cancel();

        const voice = new SpeechSynthesisUtterance(message);
        voice.rate = 0.95;
        speechSynthesis.speak(voice);
    }
}

async function enableCamera() {
    try {
        if (stream) return;

        stream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: "user",
                width: { ideal: 1280 },
                height: { ideal: 720 }
            },
            audio: false
        });

        video.srcObject = stream;

        document.getElementById("placeholder")
            .style.display = "none";

        document.getElementById("cameraStatus")
            .textContent = "Online";

        document.getElementById("status")
            .textContent = "● CAMERA READY";

        speak("Camera connected. Your session is ready.");

    } catch (error) {
        feedback.textContent =
            "Camera unavailable. Check browser permissions.";
    }
}

function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;

    return String(minutes).padStart(2, "0") +
        ":" + String(secs).padStart(2, "0");
}

function startSession() {
    if (interval) return;

    remaining = 180;
    timer.textContent = formatTime(remaining);

    document.getElementById("status")
        .textContent = "● SESSION ACTIVE";

    speak("Session started. Keep a comfortable pace.");

    interval = setInterval(() => {
        remaining--;

        timer.textContent = formatTime(remaining);

        document.getElementById("elapsed")
            .textContent = formatTime(180 - remaining);

        if (remaining === 120) {
            speak("Remember to breathe and stay comfortable.");
        }

        if (remaining === 60) {
            speak("One minute remaining. Rest if needed.");
        }

        if (remaining <= 0) {
            stopSession();
        }
    }, 1000);
}

function stopSession() {
    clearInterval(interval);
    interval = null;

    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
        video.srcObject = null;
    }

    document.getElementById("placeholder")
        .style.display = "block";

    document.getElementById("cameraStatus")
        .textContent = "Offline";

    document.getElementById("status")
        .textContent = "● STANDBY";

    speak("Session ended. Take some time to recover.");
}
