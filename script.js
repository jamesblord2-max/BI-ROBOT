const chat = document.getElementById("chat");
const welcome = document.getElementById("welcome");
const input = document.getElementById("userInput");
const sendBtn = document.getElementById("sendButton");
const attachBtn = document.getElementById("attachBtn");
const fileInput = document.getElementById("fileInput");
const preview = document.getElementById("preview");
const previewImg = document.getElementById("previewImg");
const removeImg = document.getElementById("removeImg");
const newChat = document.getElementById("newChat");

let history = [];
let pendingImage = null;

function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}   

function format(text) { 
let html = escapeHtml(text);      
html = html.split(String.fromCharCode(96, 96, 96)).map((p, i) => (i % 2 ? "<pre><code>" + p + "</code></pre>" : p)).join("");
html = html.replace(/\x60([^\x60\n]+)\x60/g, "<code>$1</code>");
html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
html = html.replace(/^\s*[*-] (.+)$/gm, "\u2022 $1");
return html;
} 
function addMessage(role, text, imageUrl, typing) {
    if (welcome) welcome.style.display = "none";
    const row = document.createElement("div");
    row.className = "row " + role;
    if (role === "bot") {
        const av = document.createElement("div");
        av.className = "avatar";
        av.textContent = "BI";
        row.appendChild(av);
    }
    const bubble = document.createElement("div");
    bubble.className = "bubble" + (typing ? " typing" : "");
    if (imageUrl) {
        const img = document.createElement("img");
        img.src = imageUrl;
        bubble.appendChild(img);
    }
    const span = document.createElement("span");
    if (role === "bot") span.innerHTML = format(text);
    else span.textContent = text;
    bubble.appendChild(span);
    row.appendChild(bubble);
    chat.appendChild(row);
    chat.scrollTop = chat.scrollHeight;
    return { bubble, span};
}

function loadimage(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const img = new Image();
            img.onload = () => {
                const scale = Math.min(1, 1024 / Math.max(img.width, img.height));
                const W = Math.round(img.width * scale);
                const h = Math.round(img.height * scale);
                const c = document.createElement("canvas");
                c.width = W;
                c.height = h;
                c.getContext("2d").drawImage(img, 0, 0, w, h);
                const url = c.toDataURL("image/jpeg", 0.85);
                resolve({ mimeType: "image/jpeg", data: url.split(".")[1], url});
            };
            img.onerror = reject;
            img.src = reader.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

attachBtn.addEventListener("click", () => fileInput.click());

fileInput.addEventListener("change", async () => {
    const file = fileInput.files[0];
    if (!file) return;
    try {
        pendingImage = await loadImage(file);
        previewImg.src = pendingImage.url;
        preview.classList.remove("hidden");
    }   catch (e) {
        alert("Could not read that image");
    }
    fileInput.value = "";
});

removeImg.addEventListener("click", () => {
    pendingImage = null;
    preview.classList.add("hidden");
});

input.addEventListener("input", () => {
  input.style.height = "auto";
  input.style.height = input.scrollHeight + "px";
});

async function send() {
    const text = input.value.trim();
    if (!text && !pendingImage) return;

    const parts = [];
    if (pendingImage) {
        parts.push({ inlineData: { mimeType: pendingImage.mimeType, data: pendingImage.data}});
    }  
    parts.push({ text: text || "Describe this image." });
    
    addMessage("user", text, pendingImage ? pendingImage.url : null);
    history.push({ role: "user", parts});

    input.value = "";
    input.style.height = "auto";
    pendingImage = null;
    preview.classList.add("hidden");
    sendBtn.disabled = true;

    const bot = addMessage("bot", "thinking...", null, true);

    try {
      let recent = history.slice(-12);
      if (recent[0].role === "model") recent.shift();
      const r = await fetch("/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" }, 
        body: JSON.stringify({ contents: recent })
      });
      const data = await r.json();
      bot.span.innerHTML = format(data.reply);
      if (data.ok) history.push({ role: "model", parts: [{ text: data.reply }] });
      else history.pop();
    } catch (e)  {
        bot.span.textContent = "Sorry, I could not reach the server.";
        history.pop();
    }
    bot.bubble.classList.remove("typing");
    chat.scrollTop = chat.scrollHeight;
    sendBtn.disabled = false;
    input.focus();
}

sendBtn.addEventListener("click", send);
input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        send();
    }
});

newChat.addEventListener("click", () => {
    history = [];
    pendingImage = null;
    preview.classList.add("hidden");
    chat.querySelectorAll(".row").forEach((el) => el.remove());
    welcome.style.display = "";
});  
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js' );  
}  
// CHANGE THIS to the id of your message input box
const INPUT_ID = 'userinput';

const micBtn = document.getElementById('micBtn');
const msgInput = document.getElementById(INPUT_ID);
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

if (!SR) {
    micBtn.style.display = 'none';
} else {
  const rec = new SR();
  rec.lang = 'en-NG';
  rec.interimResults = true;
  let listening = false;
  
  micBtn.onclick = () => {
      if (listening) rec.stop();
      else rec.start();
  };
  
  rec.onstart = () => { listening = true; micBtn.textContent = '⏹️'; };
  rec.onend = () => { listening = false; micBtn.textContent = '🎤'; };
  rec.onresult = (e) => {
      let text = '';
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
      msgInput.value = text;
  };
  rec.onerror = (e) => alert('Mic error: ' + e.error);
}     
