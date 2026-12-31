
// ========================================
// WHAT INDIA OWES RICO
// ========================================

const ORIGINAL_DEBT = 75000;

const STORAGE_KEY = "india-rico-payments-v1";
const SESSION_KEY = "india-rico-session";

// Demo credentials.
// These are not secure server-side authentication.

const USERS = {
    indiar: {
        name: "India",
        password: "IndiaRing750!"
    },
    ricoi: {
        name: "Rico",
        password: "RicoRing750!"
    }
};

const $ = id => document.getElementById(id);

let currentUser = null;

function money(cents) {
    return (cents / 100).toLocaleString("en-US", {
        style: "currency",
        currency: "USD"
    });
}

function today() {
    const date = new Date();

    return new Date(
        date.getTime() -
        date.getTimezoneOffset() * 60000
    ).toISOString().slice(0, 10);
}

function getPayments() {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (!raw) return [];

    const records = JSON.parse(raw);

    if (!Array.isArray(records)) {
        throw new Error("Invalid saved payment history.");
    }

    return records;
}

function savePayments(payments) {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(payments)
    );
}

function totalOf(payments) {
    return payments.reduce(
        (sum, payment) => sum + payment.cents,
        0
    );
}

// ========================================
// LOGIN
// ========================================

$("loginForm").addEventListener("submit", event => {
    event.preventDefault();

    const username = $("username")
        .value.trim().toLowerCase();

    const password = $("password").value;

    const user = Object.hasOwn(USERS, username)
        ? USERS[username]
        : null;

    if (!user || user.password !== password) {
        $("loginError").textContent =
            "You shall not pass! Incorrect login or passcode.";

        return;
    }

    currentUser = user.name;

    sessionStorage.setItem(
        SESSION_KEY,
        currentUser
    );

    $("loginError").textContent = "";
    $("loginForm").reset();

    showDashboard();
});

function showDashboard() {
    $("loginScreen").hidden = true;
    $("dashboard").hidden = false;

    $("welcomeUser").textContent =
        "Welcome, " + currentUser;

    $("paymentDate").value = today();
    $("paymentDate").max = today();

    renderDashboard();
}

$("logoutButton").addEventListener("click", () => {
    sessionStorage.removeItem(SESSION_KEY);

    currentUser = null;

    $("dashboard").hidden = true;
    $("loginScreen").hidden = false;

    $("paymentForm").reset();
    $("paymentMessage").textContent = "";
    $("paymentHistory").replaceChildren();

    document.body.classList.remove("debt-free");
});

// ========================================
// RECORD PAYMENT
// ========================================

$("paymentForm").addEventListener("submit", event => {
    event.preventDefault();

    if (!currentUser) return;

    const amount = Number($("amount").value);
    const cents = Math.round(amount * 100);

    const date = $("paymentDate").value;
    const note = $("note").value.trim();

    if (!Number.isFinite(amount) || cents <= 0) {
        $("paymentMessage").textContent =
            "Please enter a valid payment amount.";

        return;
    }

    if (!date || date > today()) {
        $("paymentMessage").textContent =
            "Please enter a valid payment date.";

        return;
    }

    try {
        const payments = getPayments();

        const remaining =
            ORIGINAL_DEBT - totalOf(payments);

        if (cents > remaining) {
            $("paymentMessage").textContent =
                "The payment cannot exceed " +
                money(remaining) + ".";

            return;
        }

        const payment = {
            id: crypto.randomUUID(),
            cents: cents,
            date: date,
            note: note,
            recordedBy: currentUser,
            createdAt: new Date().toISOString()
        };

        payments.push(payment);

        savePayments(payments);

        $("paymentForm").reset();
        $("paymentDate").value = today();

        renderDashboard();

        if (remaining - cents === 0) {
            $("paymentMessage").textContent =
                "THE DEBT IS DESTROYED! " +
                "INDIA IS OFFICIALLY DEBT FREE!!!";

            celebrate(true);
        } else {
            $("paymentMessage").textContent =
                money(cents) +
                " added to the pot! Another victory!!!";

            celebrate(false);
        }

    } catch (error) {
        $("paymentMessage").textContent =
            "Payment could not be saved. " +
            "Please check your browser storage.";
    }
});

// ========================================
// UPDATE DASHBOARD
// ========================================

function renderDashboard() {
    try {
        const payments = getPayments();

        const paid = totalOf(payments);

        const remaining = Math.max(
            0,
            ORIGINAL_DEBT - paid
        );

        const progress = Math.min(
            100,
            paid / ORIGINAL_DEBT * 100
        );

        $("balance").textContent = money(remaining);

        $("totalPaid").textContent = money(paid);

        $("paymentCount").textContent =
            payments.length;

        $("progressFill").style.width =
            progress + "%";

        $("progressText").textContent =
            progress.toFixed(1) + "% complete";

        $("progressTrack").setAttribute(
            "aria-valuenow",
            progress.toFixed(1)
        );

        $("amount").max =
            (remaining / 100).toFixed(2);

        $("paymentButton").disabled =
            remaining === 0;

        document.body.classList.toggle(
            "debt-free",
            remaining === 0
        );

        if (remaining === 0) {
            $("battleCry").textContent =
                "THE RING IS DESTROYED!!!";

            $("statusMessage").textContent =
                "India is officially debt free. " +
                "The quest is complete!";

        } else if (progress >= 75) {
            $("battleCry").textContent =
                "MOUNT DOOM IS IN SIGHT!!!";

            $("statusMessage").textContent =
                "The end of the journey is near.";

        } else if (progress >= 50) {
            $("battleCry").textContent =
                "HALFWAY TO FREEDOM!!!";

            $("statusMessage").textContent =
                "The Fellowship grows stronger.";

        } else if (progress > 0) {
            $("battleCry").textContent =
                "THE DEBT IS FALLING!!!";

            $("statusMessage").textContent =
                "Every payment is a victory.";

        } else {
            $("battleCry").textContent =
                "THE QUEST CONTINUES!!!";

            $("statusMessage").textContent =
                "Every coin brings us closer to victory.";
        }

        renderHistory(payments);

    } catch (error) {
        $("paymentButton").disabled = true;

        $("paymentMessage").textContent =
            "Saved records could not be loaded. " +
            "No payment data has been overwritten.";
    }
}

// ========================================
// PAYMENT HISTORY
// ========================================

function renderHistory(payments) {
    const history = $("paymentHistory");

    history.replaceChildren();

    if (payments.length === 0) {
        const empty = document.createElement("p");

        empty.className = "empty";

        empty.textContent =
            "No payments recorded. The quest awaits.";

        history.appendChild(empty);

        return;
    }

    const sorted = [...payments].sort((a, b) =>
        b.date.localeCompare(a.date) ||
        b.createdAt.localeCompare(a.createdAt)
    );

    sorted.forEach(payment => {
        const row = document.createElement("div");
        row.className = "transaction";

        const info = document.createElement("div");
        info.className = "transaction-info";

        const title = document.createElement("strong");

        title.textContent = new Date(
            payment.date + "T12:00:00"
        ).toLocaleDateString("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric"
        });

        const details = document.createElement("small");

        details.textContent =
            "Recorded by " + payment.recordedBy +
            (payment.note ? " • " + payment.note : "");

        const amount = document.createElement("div");

        amount.className = "transaction-amount";

        amount.textContent =
            "+" + money(payment.cents);

        info.append(title, details);
        row.append(info, amount);
        history.appendChild(row);
    });
}

// ========================================
// EXPORT PAYMENT HISTORY
// ========================================

$("exportButton").addEventListener("click", () => {
    if (!currentUser) return;

    try {
        const payments = getPayments();

        function csvCell(value) {
            let text = String(value ?? "");

            // Prevent spreadsheet formula injection.
            if (/^\s*[=+\-@]/.test(text)) {
                text = "'" + text;
            }

            return '"' +
                text.replace(/"/g, '""') +
                '"';
        }

        const rows = [
            ["Date", "Amount", "Recorded By", "Note"],
            ...payments.map(payment => [
                payment.date,
                (payment.cents / 100).toFixed(2),
                payment.recordedBy,
                payment.note
            ])
        ];

        const csv = rows.map(row =>
            row.map(csvCell).join(",")
        ).join("\r\n");

        const blob = new Blob(
            [csv],
            { type: "text/csv;charset=utf-8;" }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download =
            "India-Rico-Payment-History.csv";

        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(
            () => URL.revokeObjectURL(url),
            1000
        );

    } catch (error) {
        $("paymentMessage").textContent =
            "Payment history could not be exported.";
    }
});

// ========================================
// GOLDEN FIREWORKS
// ========================================

const canvas = $("fireworks");
const ctx = canvas.getContext("2d");

let particles = [];
let animating = false;

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

resizeCanvas();

window.addEventListener("resize", resizeCanvas);

function burst() {
    const x = canvas.width *
        (0.15 + Math.random() * 0.7);

    const y = canvas.height *
        (0.1 + Math.random() * 0.45);

    const colors = [
        "#f5dfa4",
        "#d8b76c",
        "#ffffff",
        "#8bc49a",
        "#ffca55"
    ];

    for (let i = 0; i < 75; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1 + Math.random() * 6;

        particles.push({
            x,
            y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 1,
            decay: 0.008 + Math.random() * 0.012,
            size: 1 + Math.random() * 2,
            color: colors[
                Math.floor(Math.random() * colors.length)
            ]
        });
    }

    if (!animating) {
        animating = true;
        requestAnimationFrame(animate);
    }
}

function animate() {
    ctx.clearRect(
        0, 0, canvas.width, canvas.height
    );

    particles = particles.filter(p => p.life > 0);

    particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.045;
        p.vx *= 0.99;
        p.life -= p.decay;

        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 8;
        ctx.shadowColor = p.color;

        ctx.beginPath();

        ctx.arc(
            p.x,
            p.y,
            p.size,
            0,
            Math.PI * 2
        );

        ctx.fill();
    });

    ctx.globalAlpha = 1;

    if (particles.length > 0) {
        requestAnimationFrame(animate);
    } else {
        animating = false;

        ctx.clearRect(
            0, 0, canvas.width, canvas.height
        );
    }
}

function celebrate(finalVictory) {
    if (window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches) return;

    const bursts = finalVictory ? 18 : 5;

    for (let i = 0; i < bursts; i++) {
        setTimeout(burst, i * 300);
    }
}

// ========================================
// RESTORE LOGIN AND UPDATE OPEN TABS
// ========================================

const savedUser = sessionStorage.getItem(SESSION_KEY);

if (savedUser === "India" || savedUser === "Rico") {
    currentUser = savedUser;
    showDashboard();
}

window.addEventListener("storage", event => {
    if (event.key === STORAGE_KEY && currentUser) {
        renderDashboard();
    }
});
