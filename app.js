// Cashier Change Trainer (Plain HTML/JS)
// - Drag money into tray
// - Touch: tap money to add
// - Mobile: drawer tabs (coins/bills)
// - Relative coin sizing via CSS classes

const centsToStr = (c) => "$" + (c / 100).toFixed(2);

const DENOMS = [
  // COINS (source images can be 256x256; display size controlled by CSS)
  { id: "penny",      label: "Penny",   cents: 1,   type: "coin", img: "currency/coins/penny.png",      css: "penny" },
  { id: "nickel",     label: "Nickel",  cents: 5,   type: "coin", img: "currency/coins/nickel.png",     css: "nickel" },
  { id: "dime",       label: "Dime",    cents: 10,  type: "coin", img: "currency/coins/dime.png",       css: "dime" },
  { id: "quarter",    label: "Quarter", cents: 25,  type: "coin", img: "currency/coins/quarter.png",    css: "quarter" },
  { id: "dollarcoin", label: "$1 Coin", cents: 100, type: "coin", img: "currency/coins/dollarcoin.png", css: "dollarcoin" },

  // BILLS (recommended source: 522x200)
  { id: "1",   label: "$1",   cents: 100,   type: "bill", img: "currency/bills/1.png" },
  { id: "5",   label: "$5",   cents: 500,   type: "bill", img: "currency/bills/5.png" },
  { id: "10",  label: "$10",  cents: 1000,  type: "bill", img: "currency/bills/10.png" },
  { id: "20",  label: "$20",  cents: 2000,  type: "bill", img: "currency/bills/20.png" },
  { id: "50",  label: "$50",  cents: 5000,  type: "bill", img: "currency/bills/50.png" },
  { id: "100", label: "$100", cents: 10000, type: "bill", img: "currency/bills/100.png" },
];

const $ = (id) => document.getElementById(id);

let tray = {};
let tx = null;
let score = 0;
let round = 1;

// timer
let ms = 0;
let timer = null;

function randomInt(min, max){ return Math.floor(Math.random() * (max - min + 1)) + min; }

function stopTimer(){
  if (timer) clearInterval(timer);
  timer = null;
}
function startTimer(){
  stopTimer();
  ms = 0;
  timer = setInterval(() => {
    ms += 100;
    $("time").textContent = (ms / 1000).toFixed(1);
  }, 100);
}

function trayTotal(){
  let sum = 0;
  for (const d of DENOMS) sum += (tray[d.id] || 0) * d.cents;
  return sum;
}

function setStatus(type, msg){
  const el = $("status");
  el.classList.remove("hidden");
  el.style.borderColor = (type === "good") ? "var(--good)" : "var(--bad)";
  el.textContent = msg;
}
function clearStatus(){
  const el = $("status");
  el.classList.add("hidden");
  el.textContent = "";
}

function addToTray(denomId, delta){
  tray[denomId] = Math.max(0, (tray[denomId] || 0) + delta);
  if (tray[denomId] === 0) delete tray[denomId];
  renderTray();
}

function buildMoneyCard(d){
  const card = document.createElement("div");
  card.className = "moneyCard";
  card.draggable = true;

  card.addEventListener("dragstart", (e) => {
    e.dataTransfer.setData("text/plain", d.id);
    e.dataTransfer.effectAllowed = "copy";
  });

  // Touch-friendly: tap to add
  card.addEventListener("click", () => addToTray(d.id, 1));

  const img = document.createElement("img");
  img.draggable = false;
  img.src = d.img;
  img.alt = d.label;

  if (d.type === "coin") img.className = `moneyImg coin ${d.css || ""}`;
  else img.className = "moneyImg bill";

  const lab = document.createElement("div");
  lab.className = "moneyLabel";
  lab.textContent = d.label;

  card.appendChild(img);
  card.appendChild(lab);
  return card;
}

function renderDrawer(){
  const coinsWrap = $("drawerCoins");
  const billsWrap = $("drawerBills");
  coinsWrap.innerHTML = "";
  billsWrap.innerHTML = "";

  for (const d of DENOMS){
    const card = buildMoneyCard(d);
    if (d.type === "coin") coinsWrap.appendChild(card);
    else billsWrap.appendChild(card);
  }
}

function renderTray(){
  const list = $("trayList");
  list.innerHTML = "";

  const keys = Object.keys(tray);
  if (keys.length === 0){
    list.innerHTML = `<div style="opacity:.6">No items yet.</div>`;
  } else {
    for (const d of DENOMS.filter(x => tray[x.id])){
      const row = document.createElement("div");
      row.className = "trayRow";

      const left = document.createElement("div");
      left.className = "left";

      const img = document.createElement("img");
      img.draggable = false;
      img.src = d.img;
      img.alt = d.label;
      if (d.type === "coin") img.className = `moneyImg coin ${d.css || ""}`;
      else img.className = "moneyImg bill";

      const text = document.createElement("div");
      text.innerHTML = `<div class="label">${d.label}</div><div class="small">${centsToStr(d.cents)} each</div>`;

      left.appendChild(img);
      left.appendChild(text);

      const controls = document.createElement("div");
      controls.className = "controls";

      const minus = document.createElement("button");
      minus.className = "btnSmall";
      minus.type = "button";
      minus.textContent = "-";
      minus.onclick = () => addToTray(d.id, -1);

      const count = document.createElement("div");
      count.className = "count";
      count.textContent = tray[d.id];

      const plus = document.createElement("button");
      plus.className = "btnSmall";
      plus.type = "button";
      plus.textContent = "+";
      plus.onclick = () => addToTray(d.id, 1);

      controls.appendChild(minus);
      controls.appendChild(count);
      controls.appendChild(plus);

      row.appendChild(left);
      row.appendChild(controls);
      list.appendChild(row);
    }
  }

  $("trayTotal").textContent = centsToStr(trayTotal());
}

function pickCashTendered(totalCents){
  // includes $50 and $100
  const candidates = [100,200,500,1000,2000,5000,10000];
  const nextDollar = Math.ceil(totalCents / 100) * 100;
  const near = [nextDollar, nextDollar + 100, nextDollar + 500, nextDollar + 1000];

  const pool = Array.from(new Set([...candidates, ...near])).filter(c => c >= totalCents);
  return pool[randomInt(0, pool.length - 1)];
}

function generateTransaction(){
  // Up to $49.99 so $50/$100 tenders appear naturally
  const total = randomInt(25, 4999);
  const paid = pickCashTendered(total);
  return { total, paid, change: paid - total };
}

function newRound(){
  tx = generateTransaction();
  tray = {};
  clearStatus();

  $("total").textContent = centsToStr(tx.total);
  $("paid").textContent = centsToStr(tx.paid);
  $("change").textContent = centsToStr(tx.change);
  $("goal").textContent = centsToStr(tx.change);

  $("round").textContent = round;
  $("score").textContent = score;

  renderTray();
  startTimer();
}

function submit(){
  stopTimer();
  const given = trayTotal();
  const owed = tx.change;

  if (given !== owed){
    setStatus("bad", `Not quite. You gave ${centsToStr(given)} but change owed is ${centsToStr(owed)}.`);
    return;
  }

  const seconds = ms / 1000;
  const timePenalty = Math.min(80, Math.floor(seconds * 2));
  const gained = Math.max(10, 120 - timePenalty);

  score += gained;
  $("score").textContent = score;

  setStatus("good", `Correct! +${gained} points. Time: ${seconds.toFixed(1)}s.`);
}

function wireDropzone(){
  const drop = $("trayDrop");
  drop.addEventListener("dragover", (e) => e.preventDefault());
  drop.addEventListener("drop", (e) => {
    e.preventDefault();
    const denomId = e.dataTransfer.getData("text/plain");
    if (denomId) addToTray(denomId, 1);
  });
}

function wireButtons(){
  $("clearBtn").onclick = () => { tray = {}; renderTray(); clearStatus(); };
  $("submitBtn").onclick = submit;
  $("nextBtn").onclick = () => { round += 1; newRound(); };
}

function wireTabs(){
  const tabCoins = $("tabCoins");
  const tabBills = $("tabBills");
  const coins = $("drawerCoins");
  const bills = $("drawerBills");

  function show(which){
    const showCoins = which === "coins";
    coins.style.display = showCoins ? "grid" : "none";
    bills.style.display = showCoins ? "none" : "grid";

    tabCoins.classList.toggle("active", showCoins);
    tabBills.classList.toggle("active", !showCoins);
  }

  tabCoins.onclick = () => show("coins");
  tabBills.onclick = () => show("bills");

  function responsive(){
    const small = window.matchMedia("(max-width: 560px)").matches;
    if (small) show("coins");
    else {
      coins.style.display = "grid";
      bills.style.display = "grid";
      tabCoins.classList.add("active");
      tabBills.classList.remove("active");
    }
  }

  window.addEventListener("resize", responsive);
  responsive();
}

// boot
renderDrawer();
wireDropzone();
wireButtons();
wireTabs();
newRound();
