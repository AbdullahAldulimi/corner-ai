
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

const canvas = document.getElementById("poseCanvas");
const ctx = canvas.getContext("2d");
const trackingBadge = document.getElementById("trackingBadge");
const trackingStatus = document.getElementById("trackingStatus");

let tracking = false;

const pose = new Pose({
    locateFile: file => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`;
    }
});

pose.setOptions({
    modelComplexity: 1,
    smoothLandmarks: true,
    enableSegmentation: false,
    minDetectionConfidence: 0.65,
    minTrackingConfidence: 0.65
});

pose.onResults(results => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!tracking) return;

    if (!results.poseLandmarks) {
        trackingBadge.textContent = "SEARCHING FOR BODY";
        trackingBadge.classList.remove("detected");
        trackingStatus.textContent = "Searching";
        return;
    }

    trackingBadge.textContent = "BODY DETECTED";
    trackingBadge.classList.add("detected");
    trackingStatus.textContent = "Active";

    drawConnectors(
        ctx,
        results.poseLandmarks,
        POSE_CONNECTIONS,
        {
            color: "#36ef9a",
            lineWidth: 3
        }
    );

    drawLandmarks(
        ctx,
        results.poseLandmarks,
        {
            color: "#ffffff",
            fillColor: "#36ef9a",
            lineWidth: 1,
            radius: 4
        }
    );
});

async function trackBody() {
    if (!tracking || !video.srcObject) return;

    try {
        if (video.readyState >= 2) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;

            await pose.send({
                image: video
            });
        }
    } catch (error) {
        console.error("Tracking error:", error);
        trackingBadge.textContent = "TRACKING ERROR";
        trackingStatus.textContent = "Unavailable";
        tracking = false;
        return;
    }

    if (tracking) {
        requestAnimationFrame(trackBody);
    }
}

video.addEventListener("playing", () => {
    if (tracking) return;

    tracking = true;
    trackingBadge.textContent = "SEARCHING FOR BODY";
    trackBody();
});

const originalStopSession = stopSession;

stopSession = function () {
    tracking = false;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    trackingBadge.textContent = "AI OFFLINE";
    trackingBadge.classList.remove("detected");
    trackingStatus.textContent = "Offline";

    originalStopSession();
};
