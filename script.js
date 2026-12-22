const db = supabase.createClient(projectUrl, publishableKey);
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
        headers: { apikey: publishableKey, "Content-Type": "application/json" },
        body: JSON.stringify(data)
    });
    if (!response.ok) throw new Error("Supabase HTTP " + response.status);
    if (!data) return response.json();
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
        byId("readMessage").textContent = item.message;
        byId("readName").textContent = "From " + item.name;
        byId("readBox").showModal();
    };
    tree.append(button);
    displayedGifts.add(item.id);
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
        message: byId("messageInput").value.trim()
    };
    
    if (!item.name || !item.message) return alert("Enter a name and message.");
    const submit = form.querySelector('[type="submit"]');
    submit.disabled = byId("formCancel").disabled = true;
    byId("writeBox").oncancel = e => e.preventDefault();
    try {
const { data, error } = await db
    .from("gifts")
    .insert(item)
    .select()
    .single();

if (error) throw error;

showGift(data);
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
    byId("hangButton").disabled = true;
    try {
        const rows = await gifts();
        rows.reverse().forEach(showGift);
        if (rows.length === 500) statusLine.textContent = "Showing the latest 500 gifts.";
        byId("hangButton").disabled = false;
    } catch {
        statusLine.textContent = "Couldn't load gifts. Check config.js, setup.sql and your connection, then refresh.";
    }
}
start();
db.channel("tree-gifts")
    .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "gifts"
    }, function (payload) {
        showGift(payload.new);
    })
    .subscribe();