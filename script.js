const playerCards = document.getElementById("player-cards");
const computerCards = document.getElementById("computer-cards");
const playerCountEl = document.getElementById("player-count");
const computerCountEl = document.getElementById("computer-count");
const remainingCountEl = document.getElementById("remaining-count");
const turnLabelEl = document.getElementById("turn-label");
const actionMessageEl = document.getElementById("action-message");
const lastCardImageEl = document.getElementById("last-card-image");
const drawButton = document.getElementById("draw-button");
const restartButton = document.getElementById("restart-button");
const resultOverlay = document.getElementById("result-overlay");
const resultTitle = document.getElementById("result-title");
const resultText = document.getElementById("result-text");
const resultRestartButton = document.getElementById("result-restart");

const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "0", "J", "Q", "K"];
const SUITS = ["S", "H", "D", "C"];
const CARD_BACK = "https://deckofcardsapi.com/static/img/back.png";

let playerHand = [];
let computerHand = [];
let gameOver = false;
let playerTurn = true;

function createDeck() {
  const deck = [];
  for (const rank of RANKS) {
    for (const suit of SUITS) {
      const code = `${rank}${suit}`;
      deck.push({ rank, suit, code });
    }
  }
  return deck.filter((card) => card.code !== "QC");
}

function shuffle(array) {
  const deck = [...array];
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function removePairs(hand) {
  const grouped = hand.reduce((acc, card) => {
    if (!acc[card.rank]) acc[card.rank] = [];
    acc[card.rank].push(card);
    return acc;
  }, {});

  const cleaned = [];
  Object.values(grouped).forEach((group) => {
    const keep = group.length % 2;
    cleaned.push(...group.slice(group.length - keep));
  });
  return cleaned;
}

function dealHands(deck) {
  playerHand = [];
  computerHand = [];
  deck.forEach((card, index) => {
    if (index % 2 === 0) {
      playerHand.push(card);
    } else {
      computerHand.push(card);
    }
  });
  playerHand = removePairs(playerHand);
  computerHand = removePairs(computerHand);
}

function getCardImageUrl(card) {
  return `https://deckofcardsapi.com/static/img/${card.code}.png`;
}

function renderHand(container, countEl, hand, showBack = true) {
  container.innerHTML = "";
  countEl.textContent = hand.length;
  hand.forEach((card, index) => {
    const cardItem = document.createElement("div");
    cardItem.className = "card-item";
    cardItem.dataset.rank = card.rank;
    cardItem.dataset.position = index;

    const cardInner = document.createElement("div");
    cardInner.className = "card-inner";

    const backFace = document.createElement("div");
    backFace.className = "card-face card-back";
    const backImg = document.createElement("img");
    backImg.src = CARD_BACK;
    backImg.alt = "背面牌";
    backFace.appendChild(backImg);

    const frontFace = document.createElement("div");
    frontFace.className = "card-face card-front";
    const frontImg = document.createElement("img");
    frontImg.src = getCardImageUrl(card);
    frontImg.alt = `${card.rank}${card.suit}`;
    frontFace.appendChild(frontImg);

    cardInner.append(backFace, frontFace);
    cardItem.appendChild(cardInner);

    if (!showBack) {
      cardItem.classList.add("flipped");
    }

    container.appendChild(cardItem);
  });
}

function findMatchedRanks(hand) {
  const grouped = hand.reduce((acc, card) => {
    acc[card.rank] = (acc[card.rank] || 0) + 1;
    return acc;
  }, {});

  return Object.entries(grouped)
    .filter(([, count]) => count % 2 === 0 && count > 0)
    .map(([rank]) => rank);
}

function animateMatchedCards(container, matchedRanks) {
  if (!matchedRanks.length) return Promise.resolve();

  const cardItems = container.querySelectorAll(".card-item");
  cardItems.forEach((item) => {
    if (matchedRanks.includes(item.dataset.rank)) {
      item.classList.add("matched");
    }
  });

  return new Promise((resolve) => setTimeout(resolve, 500));
}

function animateComputerFlip() {
  const cardItems = computerCards.querySelectorAll(".card-item");
  if (!cardItems.length) return;

  cardItems.forEach((item, index) => {
    setTimeout(() => item.classList.add("flipped"), index * 50);
  });

  setTimeout(() => {
    cardItems.forEach((item) => item.classList.remove("flipped"));
  }, 600);
}

function renderBoard() {
  renderHand(playerCards, playerCountEl, playerHand, true);
  renderHand(computerCards, computerCountEl, computerHand, true);
  remainingCountEl.textContent = playerHand.length + computerHand.length;
  turnLabelEl.textContent = playerTurn ? "玩家" : "電腦";
}

function drawRandomCard(fromHand, toHand) {
  const index = Math.floor(Math.random() * fromHand.length);
  const [card] = fromHand.splice(index, 1);
  toHand.push(card);
  return card;
}

function updateAction(message, card, owner) {
  actionMessageEl.textContent = message;
  if (card) {
    lastCardImageEl.src = getCardImageUrl(card);
    lastCardImageEl.alt = `${owner}抽到${card.rank}${card.suit}`;
  }
}

function endGame(playerWins) {
  gameOver = true;
  drawButton.disabled = true;
  resultOverlay.classList.remove("hidden");
  if (playerWins) {
    resultTitle.textContent = "你贏了！";
    resultText.textContent = "恭喜你順利擺脫鬼牌，電腦拿到最後一張鬼牌。";
  } else {
    resultTitle.textContent = "你輸了...";
    resultText.textContent = "最後你拿到鬼牌，電腦順利勝利。再試一次吧！";
  }
}

function checkGameEnd() {
  if (playerHand.length === 0) {
    endGame(true);
    return true;
  }
  if (computerHand.length === 0) {
    endGame(false);
    return true;
  }
  return false;
}

async function computerTurn() {
  if (gameOver) return;
  if (playerHand.length === 0) {
    checkGameEnd();
    return;
  }

  playerTurn = false;
  animateComputerFlip();
  const card = drawRandomCard(playerHand, computerHand);
  renderBoard();
  updateAction(`電腦從你手中抽到 ${card.rank}${card.suit}。`, card, "電腦");

  const matchedRanks = findMatchedRanks(computerHand);
  if (matchedRanks.length > 0) {
    await animateMatchedCards(computerCards, matchedRanks);
    computerHand = removePairs(computerHand);
    renderBoard();
  }

  if (checkGameEnd()) return;

  playerTurn = true;
  turnLabelEl.textContent = "玩家";
}

async function playerDraw() {
  if (gameOver || !playerTurn || computerHand.length === 0) return;

  const card = drawRandomCard(computerHand, playerHand);
  renderBoard();
  updateAction(`你從電腦手中抽到 ${card.rank}${card.suit}。`, card, "你");

  const matchedRanks = findMatchedRanks(playerHand);
  if (matchedRanks.length > 0) {
    await animateMatchedCards(playerCards, matchedRanks);
    playerHand = removePairs(playerHand);
    renderBoard();
  }

  if (checkGameEnd()) return;

  drawButton.disabled = true;
  setTimeout(async () => {
    await computerTurn();
    drawButton.disabled = false;
  }, 900);
}

function startGame() {
  const deck = shuffle(createDeck());
  dealHands(deck);
  gameOver = false;
  playerTurn = true;
  drawButton.disabled = false;
  resultOverlay.classList.add("hidden");
  lastCardImageEl.src = CARD_BACK;
  lastCardImageEl.alt = "抽到的牌";
  actionMessageEl.textContent = "點擊「抽一張」開始遊戲。";
  renderBoard();
}

function bindEvents() {
  drawButton.addEventListener("click", playerDraw);
  restartButton.addEventListener("click", startGame);
  resultRestartButton.addEventListener("click", startGame);
}

bindEvents();
startGame();
