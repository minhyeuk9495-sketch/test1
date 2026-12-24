const SUITS = [
    { key: "spade", symbol: "♠", isRed: false },
    { key: "heart", symbol: "♥", isRed: true },
    { key: "diamond", symbol: "♦", isRed: true },
    { key: "club", symbol: "♣", isRed: false },
];

const RANKS = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

const state = {
    deck: [],
    playerHand: [],
    dealerHand: [],
    phase: "READY",
    resultMessage: "새 게임을 눌러 시작하세요.",
    resultType: "",
    isBusy: false,
};

/**
 * 랭크에 따른 기본 점수를 반환한다. (A=11, J/Q/K=10, 2~10=숫자)
 * @param {string} rank
 * @returns {number}
 */
function getCardValue(rank) {
    if (rank === "A") {
        return 11;
    }
    if (rank === "J" || rank === "Q" || rank === "K") {
        return 10;
    }
    return Number(rank);
}

/**
 * 52장 표준 트럼프 덱을 생성하고 Fisher-Yates 알고리즘으로 셔플한다.
 * @returns {Array<{suit: string, symbol: string, isRed: boolean, rank: string, value: number}>}
 */
function createShuffledDeck() {
    const deck = [];
    for (const suit of SUITS) {
        for (const rank of RANKS) {
            deck.push({
                suit: suit.key,
                symbol: suit.symbol,
                isRed: suit.isRed,
                rank,
                value: getCardValue(rank),
            });
        }
    }
    for (let i = deck.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
}

/**
 * 손패의 점수를 계산한다. 합계가 21을 넘으면 A를 11에서 1로 자동 전환한다.
 * @param {Array<{rank: string, value: number}>} hand
 * @returns {number}
 */
function calculateScore(hand) {
    let score = 0;
    let aceCount = 0;
    for (const card of hand) {
        score += card.value;
        if (card.rank === "A") {
            aceCount += 1;
        }
    }
    while (score > 21 && aceCount > 0) {
        score -= 10;
        aceCount -= 1;
    }
    return score;
}

function drawCard() {
    return state.deck.pop() ?? null;
}

function createCardElement(card, isHidden = false) {
    const el = document.createElement("div");
    if (isHidden) {
        el.className = "playing-card hidden-card";
        el.textContent = "?";
        el.setAttribute("aria-label", "뒷면 카드");
        return el;
    }

    el.className = card.isRed ? "playing-card red" : "playing-card";
    el.setAttribute("aria-label", `${card.symbol} ${card.rank}`);

    const rankEl = document.createElement("span");
    rankEl.className = "card-rank";
    rankEl.textContent = card.rank;

    const suitEl = document.createElement("span");
    suitEl.className = "card-suit";
    suitEl.textContent = card.symbol;

    el.append(rankEl, suitEl);
    return el;
}

function initBlackjack() {
    const dealerScoreEl = document.querySelector("#dealer-score");
    const dealerCardsEl = document.querySelector("#dealer-cards");
    const playerScoreEl = document.querySelector("#player-score");
    const playerCardsEl = document.querySelector("#player-cards");
    const resultMessageEl = document.querySelector("#result-message");
    const hitBtn = document.querySelector("#hit-btn");
    const standBtn = document.querySelector("#stand-btn");
    const newGameBtn = document.querySelector("#new-game-btn");

    function isDealerHoleHidden() {
        if (state.phase === "PLAYER_TURN") {
            return true;
        }
        return state.phase === "RESULT" && calculateScore(state.playerHand) > 21;
    }

    function renderCards(container, hand, hideSecondCard) {
        container.innerHTML = "";
        hand.forEach((card, index) => {
            const hidden = hideSecondCard && index === 1;
            container.appendChild(createCardElement(card, hidden));
        });
    }

    function render() {
        const hideHole = isDealerHoleHidden();
        renderCards(dealerCardsEl, state.dealerHand, hideHole);
        renderCards(playerCardsEl, state.playerHand, false);

        if (state.dealerHand.length === 0) {
            dealerScoreEl.textContent = "0";
        } else if (hideHole) {
            dealerScoreEl.textContent = `${calculateScore([state.dealerHand[0]])} + ?`;
        } else {
            dealerScoreEl.textContent = String(calculateScore(state.dealerHand));
        }

        playerScoreEl.textContent = String(calculateScore(state.playerHand));

        resultMessageEl.textContent = state.resultMessage;
        resultMessageEl.classList.remove("win", "lose", "draw");
        if (state.resultType) {
            resultMessageEl.classList.add(state.resultType);
        }

        const isPlayerTurn = state.phase === "PLAYER_TURN" && !state.isBusy;
        const isFinishedOrReady =
            (state.phase === "READY" || state.phase === "RESULT") && !state.isBusy;

        hitBtn.disabled = !isPlayerTurn;
        standBtn.disabled = !isPlayerTurn;
        newGameBtn.disabled = !isFinishedOrReady;
    }

    function finishGame(message, type) {
        state.phase = "RESULT";
        state.resultMessage = message;
        state.resultType = type;
        state.isBusy = false;
        render();
    }

    function judgeFinalHands() {
        const playerScore = calculateScore(state.playerHand);
        const dealerScore = calculateScore(state.dealerHand);

        if (playerScore > 21) {
            finishGame("버스트! 패배했습니다.", "lose");
            return;
        }
        if (dealerScore > 21) {
            finishGame("딜러 버스트! 승리했습니다.", "win");
            return;
        }
        if (playerScore > dealerScore) {
            finishGame("승리했습니다!", "win");
            return;
        }
        if (playerScore < dealerScore) {
            finishGame("패배했습니다.", "lose");
            return;
        }
        finishGame("무승부입니다.", "draw");
    }

    function startNewGame() {
        if (state.phase === "PLAYER_TURN" || state.phase === "DEALER_TURN" || state.isBusy) {
            return;
        }
        state.isBusy = true;
        state.deck = createShuffledDeck();
        state.playerHand = [drawCard(), drawCard()].filter(Boolean);
        state.dealerHand = [drawCard(), drawCard()].filter(Boolean);
        state.resultType = "";

        const playerScore = calculateScore(state.playerHand);
        const dealerScore = calculateScore(state.dealerHand);

        if (playerScore === 21 && dealerScore === 21) {
            finishGame("무승부입니다. (양쪽 블랙잭)", "draw");
            return;
        }
        if (playerScore === 21) {
            finishGame("블랙잭! 승리했습니다.", "win");
            return;
        }
        if (dealerScore === 21) {
            finishGame("딜러 블랙잭! 패배했습니다.", "lose");
            return;
        }

        state.phase = "PLAYER_TURN";
        state.resultMessage = "히트 또는 스탠드를 선택하세요.";
        state.isBusy = false;
        render();
    }

    function handleHit() {
        if (state.phase !== "PLAYER_TURN" || state.isBusy) {
            return;
        }
        state.isBusy = true;
        render();

        const card = drawCard();
        if (card) {
            state.playerHand.push(card);
        }

        if (calculateScore(state.playerHand) > 21) {
            finishGame("버스트! 패배했습니다.", "lose");
            return;
        }

        state.isBusy = false;
        render();
    }

    function handleStand() {
        if (state.phase !== "PLAYER_TURN" || state.isBusy) {
            return;
        }
        state.phase = "DEALER_TURN";
        state.isBusy = true;
        render();

        while (calculateScore(state.dealerHand) <= 16) {
            const card = drawCard();
            if (!card) {
                break;
            }
            state.dealerHand.push(card);
        }

        judgeFinalHands();
    }

    hitBtn.addEventListener("click", handleHit);
    standBtn.addEventListener("click", handleStand);
    newGameBtn.addEventListener("click", startNewGame);

    render();
}

if (typeof document !== "undefined") {
    initBlackjack();
}
