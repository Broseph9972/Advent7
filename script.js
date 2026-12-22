const displayedGifts = new Set();

const byId = id => document.getElementById(id);
const tree = byId("tree");
const form = byId("form");
const statusLine = byId("status");
const preview = !projectUrl && !publishableKey;
const previewNote = "Preview only — gifts disappear on refresh.";
let position;
let total = 0;

async function gifts(data) {
    const url = projectUrl.trim().replace(/\/$/, "") + "/rest/v1/gifts";
    const response = await fetch(data ? url : url + "?select=*&order=created_at.desc,id.desc&limit=500", {
        method: data ? "POST" : "GET",
        headers: { apikey: publishableKey, "Content-Type": "application/json",
            ...(data ? { Prefer: "return=representation" } : {}) },
        body: JSON.stringify(data)
    });
    if (!response.ok) throw new Error("Supabase HTTP " + response.status);
    const rows = await response.json();
    return data ? rows[0] : rows;
}

function showGift(item) {
    if (displayedGifts.has(item.id)) return;
    displayedGifts.add(item.id);
    const button = document.createElement("button");
    button.className = "gift";
    button.style.left = item.x + "%";
    button.style.top = item.y + "%";
    const image = document.createElement("img");
    image.src = item.gift;
    image.alt = "Read gift from " + item.name;
    button.append(image);
    button.onclick = () => {
        byId("readGift").src = item.gift;
        const message = byId("readMessage");
        const reveal = byId("revealButton");
        message.hidden = Boolean(item.spoiler);
        message.textContent = item.spoiler ? "" : item.message;
        reveal.hidden = !item.spoiler;
        reveal.onclick = () => {
            message.textContent = item.message;
            message.hidden = false;
            reveal.hidden = true;
            message.focus();
        };
        byId("readName").textContent = "From " + item.name;
        byId("readBox").showModal();
    };
    tree.append(button);
    total++;
    byId("count").textContent = total + (total === 1 ? " message!" : " messages!");
}

function placing(active) {
    tree.classList.toggle("placing", active);
    byId("hint").hidden = byId("cancelButton").hidden = !active;
    byId("hangButton").hidden = active;
}
byId("hangButton").onclick = () => placing(true);
byId("cancelButton").onclick = () => placing(false);
byId("closeButton").onclick = () => byId("readBox").close();
byId("formCancel").onclick = () => byId("writeBox").close();
byId("treeImage").onclick = event => {
    if (!tree.classList.contains("placing")) return;
    const bounds = tree.getBoundingClientRect();
    position = {
        x: 100 * (event.clientX - bounds.left) / bounds.width,
        y: 100 * (event.clientY - bounds.top) / bounds.height
    };
    placing(false);
    byId("writeBox").showModal();
};

form.onsubmit = async event => {
    event.preventDefault();
    const item = {
        ...position,
        gift: new FormData(form).get("gift"),
        name: byId("nameInput").value.trim(),
        message: byId("messageInput").value.trim(),
        spoiler: byId("spoilerInput").checked
    };

    if (!item.name || !item.message) return alert("Enter a name and message.");
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = byId("formCancel").disabled = true;
    byId("writeBox").oncancel = e => e.preventDefault();
    try {
        showGift(preview ? { ...item, id: total } : await gifts(item));
        form.reset();
        byId("writeBox").close();
    } catch {
        alert("Couldn't confirm your gift was saved. Check your connection and Supabase settings.");
    } finally {
        submit.disabled = byId("formCancel").disabled = false;
        byId("writeBox").oncancel = null;
    }
};

async function start() {
    if (preview) {
        statusLine.textContent = previewNote;
        return;
    }
    try {
        const rows = await gifts();
        rows.reverse().forEach(showGift);
        if (rows.length === 500) statusLine.textContent = "Showing the latest 500 gifts.";
    } catch {
        statusLine.textContent = "Couldn't load gifts. Check config.js, setup.sql and your connection, then refresh.";
    }
}
start();

function liveUnavailable() {
    if (!preview && !statusLine.textContent) {
        statusLine.textContent = "Live updates unavailable. Refresh to see new gifts.";
    }
}

function connectLive() {
    if (preview) return;
    const db = supabase.createClient(projectUrl, publishableKey);
    db.channel("tree-gifts")
        .on("postgres_changes", {
            event: "INSERT",
            schema: "public",
            table: "gifts"
        }, payload => showGift(payload.new))
        .subscribe(state => {
            if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") liveUnavailable();
        });
}

function addSnow() {
    const snow = byId("snow");
    const count = Math.min(120, Math.max(32, Math.round(innerWidth / 15)));
    for (let i = 0; i < count; i++) {
        const flake = document.createElement("span");
        const depth = Math.random();
        const duration = 24 - depth * 13;
        flake.textContent = i % 3 === 0 ? "❄︎" : "•";
        flake.style.left = Math.random() * 100 + "%";
        flake.style.fontSize = 10 + depth * 14 + "px";
        flake.style.opacity = 0.3 + depth * 0.5;
        flake.style.setProperty("--drift", Math.random() * 80 - 40 + "px");
        flake.style.animationDuration = duration + "s";
        // Start partway through the fall so the sky is full on first load.
        flake.style.animationDelay = -Math.random() * duration + "s";
        snow.append(flake);
    }
}
addSnow();
