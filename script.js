
import { db } from "./firebase.js";

import {
    collection,
    addDoc,
    getDocs,
    query,
    orderBy,
    serverTimestamp,
    doc,
    getDoc,
    setDoc,
    increment
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";


// ==================================================
// GARBAGE DATA 30 ITEMS
// ==================================================

const plastics = [

    // 🟢 ขยะเปียก 8 ชนิด
    { type: "organic", name: "เศษอาหาร", emoji: "🍚" },
    { type: "organic", name: "เปลือกกล้วย", emoji: "🍌" },
    { type: "organic", name: "เปลือกส้ม", emoji: "🍊" },
    { type: "organic", name: "ก้างปลา", emoji: "🐟" },
    { type: "organic", name: "เปลือกไข่", emoji: "🥚" },
    { type: "organic", name: "ใบไม้", emoji: "🍂" },
    { type: "organic", name: "เศษผัก", emoji: "🥬" },
    { type: "organic", name: "กากกาแฟ", emoji: "☕" },

    // 🟡 ขยะรีไซเคิล 8 ชนิด
    { type: "recycle", name: "ขวดน้ำพลาสติก", emoji: "🧴" },
    { type: "recycle", name: "ขวดแก้ว", emoji: "🍾" },
    { type: "recycle", name: "กระป๋องอะลูมิเนียม", emoji: "🥫" },
    { type: "recycle", name: "กระดาษหนังสือพิมพ์", emoji: "📰" },
    { type: "recycle", name: "กล่องกระดาษ", emoji: "📦" },
    { type: "recycle", name: "กระดาษ A4", emoji: "📄" },
    { type: "recycle", name: "ขวดพลาสติกแชมพู", emoji: "🧴" },
    { type: "recycle", name: "กระป๋องเครื่องดื่ม", emoji: "🥤" },

    // 🔵 ขยะทั่วไป 7 ชนิด
    { type: "general", name: "ถุงขนม", emoji: "🍬" },
    { type: "general", name: "กล่องโฟมเปื้อนอาหาร", emoji: "🥡" },
    { type: "general", name: "ซองบะหมี่กึ่งสำเร็จรูป", emoji: "🍜" },
    { type: "general", name: "หลอดพลาสติก", emoji: "🥤" },
    { type: "general", name: "ทิชชูใช้แล้ว", emoji: "🧻" },
    { type: "general", name: "หน้ากากอนามัยใช้แล้ว", emoji: "😷" },
    { type: "general", name: "เศษผ้า", emoji: "🧵" },

    // 🔴 ขยะอันตราย 7 ชนิด
    { type: "hazardous", name: "ถ่านไฟฉาย", emoji: "🔋" },
    { type: "hazardous", name: "หลอดไฟ", emoji: "💡" },
    { type: "hazardous", name: "กระป๋องสเปรย์", emoji: "🧴" },
    { type: "hazardous", name: "แบตเตอรี่", emoji: "🔋" },
    { type: "hazardous", name: "ยาหมดอายุ", emoji: "💊" },
    { type: "hazardous", name: "ขวดสารเคมี", emoji: "🧪" },
    { type: "hazardous", name: "ภาชนะบรรจุยาฆ่าแมลง", emoji: "☠️" }

];


// ==================================================
// GAME VARIABLES
// ==================================================

let score = 0;
let timeLeft = 60;

let correct = 0;
let wrong = 0;

let currentTrash = null;
let gameTimer = null;
let feedbackTimeout = null;

let isGameRunning = false;
let isAnswerLocked = false;

let playerName = "";
let playerClass = "";


// ==================================================
// ELEMENTS
// ==================================================

const startScreen = document.getElementById("startScreen");
const gameScreen = document.getElementById("gameScreen");
const resultScreen = document.getElementById("resultScreen");

const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const homeBtn = document.getElementById("homeBtn");

const scoreElement = document.getElementById("score");
const timerElement = document.getElementById("timer");

const trashCard = document.getElementById("trashCard");
const trashEmoji = document.getElementById("trashEmoji");
const trashName = document.getElementById("trashName");
const trashCode = document.getElementById("trashCode");

const binsContainer = document.getElementById("bins");

const feedback = document.getElementById("feedback");

const finalScore = document.getElementById("finalScore");
const correctCount = document.getElementById("correctCount");
const wrongCount = document.getElementById("wrongCount");

const totalPlays = document.getElementById("totalPlays");
const leaderboardList = document.getElementById("leaderboardList");

const playerNameInput = document.getElementById("playerName");
const playerClassInput = document.getElementById("playerClass");


// ==================================================
// CATEGORY DATA
// ==================================================

const categoryNames = {
    organic: "ไม่บอก",
    recycle: "ไม่บอก",
    general: "ไม่บอก",
    hazardous: "ไม่บอก"
};

const bins = [
    {
        type: "organic",
        name: "ขยะเปียก",
        number: 1,
        emoji: "🟢"
    },
    {
        type: "recycle",
        name: "ขยะรีไซเคิล",
        number: 2,
        emoji: "🟡"
    },
    {
        type: "general",
        name: "ขยะทั่วไป",
        number: 3,
        emoji: "🔵"
    },
    {
        type: "hazardous",
        name: "ขยะอันตราย",
        number: 4,
        emoji: "🔴"
    }
];


// ==================================================
// FIREBASE SAVE SCORE
// ==================================================

async function saveScoreToFirebase() {

    try {

        await addDoc(
            collection(db, "leaderboard"),
            {
                name: playerName,
                className: playerClass,
                score: score,
                correct: correct,
                wrong: wrong,
                createdAt: serverTimestamp()
            }
        );

        console.log("บันทึกคะแนนสำเร็จ");

    } catch (error) {

        console.error("บันทึกคะแนนไม่สำเร็จ:", error);

    }

}


// ==================================================
// FIREBASE PLAY COUNT
// ==================================================

async function addPlay() {

    try {

        const statsRef = doc(db, "stats", "game");

        await setDoc(
            statsRef,
            {
                totalPlays: increment(1)
            },
            {
                merge: true
            }
        );

        console.log("เพิ่มจำนวนการเล่นสำเร็จ");

    } catch (error) {

        console.error("เพิ่มจำนวนการเล่นไม่สำเร็จ:", error);

    }

}


// ==================================================
// LOAD PLAY COUNT
// ==================================================

async function loadPlayCount() {

    try {

        const statsRef = doc(db, "stats", "game");

        const snapshot = await getDoc(statsRef);

        if (snapshot.exists()) {

            const data = snapshot.data();

            totalPlays.textContent = data.totalPlays || 0;

        } else {

            totalPlays.textContent = 0;

        }

    } catch (error) {

        console.error("โหลดจำนวนเล่นไม่สำเร็จ:", error);

        totalPlays.textContent = 0;

    }

}


// ==================================================
// ESCAPE HTML
// ==================================================

function escapeHTML(text) {

    return String(text ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");

}


// ==================================================
// LEADERBOARD
// ==================================================

async function displayLeaderboard() {

    leaderboardList.innerHTML = `
        <div style="
            text-align:center;
            color:#94a3b8;
            padding:15px;
        ">
            กำลังโหลดคะแนน...
        </div>
    `;

    try {

        const leaderboardQuery = query(
            collection(db, "leaderboard"),
            orderBy("score", "desc")
        );

        const snapshot = await getDocs(leaderboardQuery);

        leaderboardList.innerHTML = "";

        if (snapshot.empty) {

            leaderboardList.innerHTML = `
                <div style="
                    text-align:center;
                    color:#94a3b8;
                    padding:10px;
                ">
                    ยังไม่มีคะแนน
                </div>
            `;

            return;

        }

        let index = 0;

        snapshot.forEach(documentSnapshot => {

            const player = documentSnapshot.data();

            const item = document.createElement("div");

            item.className = "leaderboard-item";

            let medal = "";

            if (index === 0) medal = "🥇";
            if (index === 1) medal = "🥈";
            if (index === 2) medal = "🥉";

            item.innerHTML = `

                <div class="leaderboard-left">

                    <div class="rank">
                        ${medal || index + 1}
                    </div>

                    <div class="player-name">

                        <strong>
                            ${escapeHTML(player.name)}
                        </strong>

                        <span class="player-class">
                            ${escapeHTML(player.className)}
                        </span>

                    </div>

                </div>

                <div class="player-score">
                    ${Number(player.score) || 0} ⭐
                </div>

            `;

            leaderboardList.appendChild(item);

            index++;

        });

    } catch (error) {

        console.error("โหลด Leaderboard ไม่สำเร็จ:", error);

        leaderboardList.innerHTML = `
            <div style="
                text-align:center;
                color:#ef4444;
                padding:10px;
            ">
                โหลด Leaderboard ไม่สำเร็จ
            </div>
        `;

    }

}


// ==================================================
// CREATE BINS
// ==================================================

function createBins() {

    binsContainer.innerHTML = "";

    bins.forEach(binData => {

        const bin = document.createElement("div");

        bin.classList.add("bin");

        bin.dataset.type = binData.type;

        bin.innerHTML = `

            <div class="bin-icon">
                🗑️
            </div>

            <div class="bin-name">
                ${binData.name}
            </div>

            <div class="bin-number">
                ถังที่ ${binData.number}
            </div>

        `;

        // Desktop Drag & Drop
        bin.addEventListener("dragover", handleDragOver);

        bin.addEventListener("drop", function(event) {

            event.preventDefault();

            if (!isGameRunning) return;

            checkAnswer(binData.type, bin);

        });

        // Mobile Click
        bin.addEventListener("click", function() {

            if (!isGameRunning) return;

            checkAnswer(binData.type, bin);

        });

        binsContainer.appendChild(bin);

    });

}


// ==================================================
// START GAME
// ==================================================

function startGame() {

    const name = playerNameInput.value.trim();

    const playerClassValue = playerClassInput.value.trim();

    if (!name) {

        alert("กรุณากรอกชื่อก่อนเริ่มเกม");

        playerNameInput.focus();

        return;

    }

    if (!playerClassValue) {

        alert("กรุณากรอกชั้นก่อนเริ่มเกม");

        playerClassInput.focus();

        return;

    }

    playerName = name;

    playerClass = playerClassValue;

    // Reset
    score = 0;
    timeLeft = 30;
    correct = 0;
    wrong = 0;

    currentTrash = null;

    isAnswerLocked = false;
    isGameRunning = true;

    scoreElement.textContent = score;

    timerElement.textContent = timeLeft;

    clearInterval(gameTimer);

    clearTimeout(feedbackTimeout);

    // Switch screen
    startScreen.classList.remove("active");

    resultScreen.classList.remove("active");

    gameScreen.classList.add("active");

    createBins();

    nextTrash();

    // Timer
    gameTimer = setInterval(() => {

        if (!isGameRunning) return;

        timeLeft--;

        timerElement.textContent = timeLeft;

        if (timeLeft <= 0) {

            endGame();

        }

    }, 1000);

}


// ==================================================
// NEXT TRASH
// ==================================================

function nextTrash() {

    const randomIndex = Math.floor(
        Math.random() * plastics.length
    );

    currentTrash = plastics[randomIndex];

    trashEmoji.textContent = currentTrash.emoji;

    trashName.textContent = currentTrash.name;

    trashCode.textContent =
        "♻️ " + categoryNames[currentTrash.type];

    isAnswerLocked = false;

}


// ==================================================
// DRAG AND DROP
// ==================================================

trashCard.addEventListener("dragstart", function(event) {

    if (!isGameRunning || isAnswerLocked) {

        event.preventDefault();

        return;

    }

    event.dataTransfer.setData(
        "text/plain",
        currentTrash.type
    );

});


function handleDragOver(event) {

    event.preventDefault();

}


// ==================================================
// CHECK ANSWER
// ==================================================

function checkAnswer(selectedType, selectedBin) {

    if (
        !currentTrash ||
        !isGameRunning ||
        isAnswerLocked
    ) {
        return;
    }

    // ป้องกันการตอบซ้ำ
    isAnswerLocked = true;

    // CORRECT
    if (selectedType === currentTrash.type) {

        score += 10;

        correct++;

        scoreElement.textContent = score;

        selectedBin.classList.add("correct");

        showFeedback(
            "ถูกต้อง! +10 คะแนน",
            "correct"
        );

        setTimeout(() => {

            selectedBin.classList.remove("correct");

            if (isGameRunning) {

                nextTrash();

            }

        }, 450);

    }

    // WRONG
    else {

        score -= 5;

        wrong++;

        if (score < 0) {
            score = 0;
        }

        scoreElement.textContent = score;

        selectedBin.classList.add("wrong");

        showFeedback(
            "ผิด! ลองใหม่อีกครั้ง -5 คะแนน",
            "wrong"
        );

        setTimeout(() => {

            selectedBin.classList.remove("wrong");

            if (isGameRunning) {

                isAnswerLocked = false;

            }

        }, 450);

    }

}


// ==================================================
// FEEDBACK
// ==================================================

function showFeedback(message, type) {

    clearTimeout(feedbackTimeout);

    feedback.textContent = message;

    feedback.className = `feedback show ${type}`;

    feedbackTimeout = setTimeout(() => {

        feedback.classList.remove("show");

    }, 800);

}


// ==================================================
// END GAME
// ==================================================

async function endGame() {

    if (!isGameRunning) return;

    isGameRunning = false;

    isAnswerLocked = true;

    clearInterval(gameTimer);

    // Show result
    finalScore.textContent = score;

    correctCount.textContent = correct;

    wrongCount.textContent = wrong;

    gameScreen.classList.remove("active");

    startScreen.classList.remove("active");

    resultScreen.classList.add("active");

    // Firebase
    await addPlay();

    await saveScoreToFirebase();

    await loadPlayCount();

    await displayLeaderboard();

}


// ==================================================
// HOME
// ==================================================

function goHome() {

    isGameRunning = false;

    isAnswerLocked = true;

    clearInterval(gameTimer);

    clearTimeout(feedbackTimeout);

    gameScreen.classList.remove("active");

    resultScreen.classList.remove("active");

    startScreen.classList.add("active");

    displayLeaderboard();

    loadPlayCount();

}


// ==================================================
// INITIAL LOAD 
// ==================================================

displayLeaderboard();

loadPlayCount();

createBins();


// ==================================================
// BUTTON EVENTS
// ==================================================

startBtn.addEventListener("click", startGame);

restartBtn.addEventListener("click", startGame);

homeBtn.addEventListener("click", goHome);
