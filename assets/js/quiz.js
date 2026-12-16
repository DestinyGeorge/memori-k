// LocalStorage Key Constant
const STORAGE_KEY = 'memorik_cards_data';
const SELECTED_IDS_KEY = 'memorik_selected_card_ids';

// State Variables
let allCards = [];
let quizCards = [];
let currentIndex = 0;
let timerInterval = null;
let totalSeconds = 0;
let isAnswered = false;


document.addEventListener('DOMContentLoaded', () => {

    allCards = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    const savedIds = JSON.parse(localStorage.getItem(SELECTED_IDS_KEY)) || [];

    if (allCards.length === 0 || savedIds.length === 0) {
        window.location.href = 'index.html';
        return;
    }

    // Filter master cards using saved selected IDs
    quizCards = allCards.filter(card => savedIds.includes(String(card.id)));

    const deckCount = document.getElementById("deck-card-count");
    deckCount.textContent = quizCards.length;

    const startBtn = document.getElementById("start-btn");
    startBtn.addEventListener("click", ()=>{
        loadQuizSession();
    });

    const options = document.querySelectorAll("#options-container .flashcard");
    for (let opt of options) {
        opt.addEventListener("click", checkAnswer);
    }

    const continueBtn = document.getElementById("continue-btn");
    continueBtn.addEventListener("click",()=>{
        nextQuestion();
    });

    const resultExitBtn = document.getElementById("result-exit");
    resultExitBtn.addEventListener("click",ExitQuiz);

    // Round Completion Modal Buttons
    const roundContinueBtn = document.getElementById("round-continue-btn");
    if (roundContinueBtn) {
        roundContinueBtn.addEventListener("click", () => {
            const modalEl = document.getElementById("roundCompleteModal");
            const modalInstance = bootstrap.Modal.getInstance(modalEl);
            if (modalInstance) {
                modalInstance.hide();
            }

            // Reset round state and reshuffle for a new round
            currentIndex = 0;
            shuffleArray(quizCards);
            loadQuizSession();
        });
    }

    const roundExitBtn = document.getElementById("round-exit-btn");
    if (roundExitBtn) {
        roundExitBtn.addEventListener("click", () => {
            ExitQuiz();
        });
    }



});


/**
* Initializes a quiz round by resetting the index, shuffling quizCards,
* and transitioning from the start screen to the active quiz screen.
*/
function loadQuizSession() {
    currentIndex = 0;
    shuffleArray(quizCards);

    const startScreen = document.getElementById("start-screen");
    const quizScreen = document.getElementById("quiz-screen");

    startScreen.classList.add("d-none");
    quizScreen.classList.remove("d-none");

    updateQuizScreen();

    quizScreen.scrollIntoView({ behavior: "smooth", block: "end" });

}

/**
* Randomly shuffles an array in place.
* @param {Array} arr - The array to shuffle.
*/
function shuffleArray(arr) {
  	arr.sort(function (a, b) {
    	return Math.random() - 0.5;
  	});
}

/**
* Pads a single-digit number with a leading zero for timer formatting.
* @param {number} val - The numeric value to pad.
* @returns {string} Zero-padded two-character string.
*/
function pad(val) {
  var valString = val + "";
  if (valString.length < 2) {
    return "0" + valString;
  } else {
    return valString;
  }
}

/**
* Enables or disables click interaction on answer option cards based on isAnswered state.
*/
function optionClickToggle(){
    const options = document.querySelectorAll("#options-container .flashcard");
    for (let opt of options) {
        if(isAnswered){
            opt.classList.add('not-clickable');
        }else{
            opt.classList.remove('not-clickable');
        }
    }
}

/**
* Starts the 15-second countdown timer for the current question and triggers
* an automatic timeout check if time expires.
*/
function startTimer() {
    clearInterval(timerInterval); // Clear any existing timer before starting a new one

    const timerEl = document.getElementById("timer");
    totalSeconds = 0;
    timerEl.textContent = "00:00";

    timerInterval = setInterval(() => {
        totalSeconds++;
        timerEl.textContent = `${pad(parseInt(totalSeconds / 60))}:${pad(totalSeconds % 60)}`;
        if (totalSeconds >= 15) {
            clearInterval(timerInterval);
            checkAnswer();
        }
    }, 1000);
}

/**
* Resets answer states, restarts the timer, and renders the current Korean prompt
* along with four shuffled multiple-choice English options.
*/
function updateQuizScreen(){

    isAnswered = false;
    optionClickToggle(); //untoggle

    const optionCards = document.getElementsByClassName("option");
    for (let opt of optionCards) {
        opt.querySelector(".flashcard").classList.remove("correct-answer");
        opt.querySelector(".flashcard").classList.remove("incorrect-answer");
    }

    //Question Progress
    const questionNum = document.getElementById("question-progress");
    questionNum.textContent = `Question: ${currentIndex+1} /${quizCards.length}` ;

    const currentCard = quizCards[currentIndex];

    //Timer
    startTimer();



    //Korean Word
    const question = document.getElementById("question");
    question.textContent = currentCard.korean;

    // Build 4 unique options (fall back to allCards if fewer than 4 cards are selected)
    const chosenCards = [currentCard];
    const distractorPool = quizCards.length >= 4 ? quizCards : allCards;

    while (chosenCards.length < 4 ) {
        const randCard = distractorPool[Math.floor(Math.random() * distractorPool.length)];
        if (!chosenCards.includes(randCard)) {
            chosenCards.push(randCard);
        }
    }

    shuffleArray(chosenCards);
    const answerOptions = chosenCards.map(card => card.english);

    //Display Options
    const options = document.getElementsByClassName("option-text");
    let optIndex = 0;
    for (let opt of options) {
        opt.textContent = `${answerOptions[optIndex]}`;
        optIndex++;
    }

}

/**
* Evaluates the selected answer option (or timeout state), highlights correct/incorrect
* feedback on the option cards, updates card stats, and displays the results modal.
* @param {Event|null} [e=null] - The click event from the selected option card, or null on timeout.
*/
function checkAnswer(e = null){
    if (isAnswered) return; // Prevent Double Click
    clearInterval(timerInterval); // Stops the timer immediately on selection

    isAnswered = true;
    optionClickToggle();

    const isTimedOut = (e === null);

    // Only read the clicked card if `e` is an actual click event 
    const selectedOption = e ? e.currentTarget : null;
    const selectedAnswer = selectedOption ? selectedOption.querySelector(".option-text").textContent : null;
    
    //check answer
    const isCorrect = (selectedAnswer === quizCards[currentIndex].english);


    // Highlight the right answer in green, and the wrong clicked card in red
    const options = document.getElementsByClassName("option-text");
    for (let opt of options){
        if (opt.textContent == quizCards[currentIndex].english){
            opt.closest(".flashcard").classList.add("correct-answer");
        } else if (!isCorrect && selectedOption){
            selectedOption.classList.add("incorrect-answer");
        }
    }

    const isNewBestTime = calculateResults(isCorrect);
    showResults(isCorrect, isTimedOut, isNewBestTime);

}


/**
* Calculates recall speed points, updates the card's rolling 3-attempt streak history,
* recalculates its star rating and personal best time, and saves changes to LocalStorage.
* @param {boolean} isCorrect - Whether the user answered the question correctly.
* @returns {boolean} True if a new personal best recall time was achieved, otherwise false.
*/
function calculateResults(isCorrect){
    let isNewBestTime = false;
    let score = 0;
    if(isCorrect){
        if(totalSeconds < 4){
            score = 3;
        } else if (totalSeconds <= 7){
            score = 2;
        }else if (totalSeconds <= 15){
            score = 1;
        }                              
    }

    // Safely Update Streak History
    if (!Array.isArray(quizCards[currentIndex].streakHistory)) {
        quizCards[currentIndex].streakHistory = [0, 0, 0];
    }

    let streakArray = quizCards[currentIndex].streakHistory;
    streakArray.push(score); // Add latest score to the end

    if(streakArray.length > 3){
        streakArray.shift();  // Only keep the last 3 attempts
    }

    //Update Word Rating
    let overallPoints = 0;
    for(let attempt of streakArray){
        overallPoints += attempt;
    }

    let newRating = 0;
    if (overallPoints >= 7) {
        newRating = 3;
    } else if (overallPoints >= 5) {
        newRating = 2;
    } else if (overallPoints >= 1) {
        newRating = 1;
    }

    quizCards[currentIndex].rating = Math.max(quizCards[currentIndex].rating || 0, newRating); //User keeps highest star attainment

    // Best Time 
    if (isCorrect) {
        if (quizCards[currentIndex].bestTimeSeconds == null) {
            quizCards[currentIndex].bestTimeSeconds = totalSeconds;
            isNewBestTime = true;
        } else if (totalSeconds < quizCards[currentIndex].bestTimeSeconds) {
            quizCards[currentIndex].bestTimeSeconds = totalSeconds;
            isNewBestTime = true; 
        }
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(allCards)); // Update Local Storage
    return isNewBestTime;
}

/**
* Populates and displays the Question Result modal with outcome title, best-time badge,
* updated mastery stars, elapsed time, and 3-attempt streak indicators.
* @param {boolean} isCorrect - Whether the user's answer was correct.
* @param {boolean} isTimedOut - Whether the question ended due to the 15-second timer expiring.
* @param {boolean} isNewBestTime - Whether the user set a new fastest recall time for this card.
*/
function showResults(isCorrect, isTimedOut, isNewBestTime){

    // Update Heading Text & Color
    const titleEl = document.getElementById("resultModalLabel");
    if (isTimedOut) {
        titleEl.textContent = "Time's Up!";
        titleEl.style.color = "var(--primary-color-base)";
    } else if (isCorrect) {
        titleEl.textContent = totalSeconds < 4 ? "Excellent!" : "Correct!";
        titleEl.style.color = totalSeconds < 4 ? "var(--accent-purple-base)" : "var(--primary-color-base)";
    } else {
        titleEl.textContent = "Incorrect";
        titleEl.style.color = "var(--primary-color-base)";
    }

    // 2. Toggle New Best Time Badge
    const bestBadge = document.getElementById("new-best-badge");
    if (bestBadge) {
        if (isNewBestTime) {
            bestBadge.classList.remove("d-none");
        } else {
            bestBadge.classList.add("d-none");
        }
    }

    //Render Stars
    const starsContainer = document.getElementById("modal-stars");
    let rating = quizCards[currentIndex].rating;
    starsContainer.title = ``;
    switch(rating){
        case 0:
            starsContainer.title = `Unknown`;
            break;
        case 1:
            starsContainer.title = `Weak`;
            break;
        case 2:
            starsContainer.title = `Familiar`;
            break;
        case 3:
            starsContainer.title = `Memorised`;
            break;
    }

    const stars = starsContainer.querySelectorAll(".fa-star");
    stars.forEach((star, index) => {
        const starLevel = index + 1;
        if (starLevel <= rating) {
            star.className = "fa-solid fa-star text-gold";
        } else {
            star.className = "fa-solid fa-star text-empty";
        }
    });


    //Render Time
    const modalTimeText = document.getElementById("modal-time");
    const timerElText = document.getElementById("timer").textContent;

    modalTimeText.textContent = timerElText;

    // Render Streak History
    const streakContainer = document.getElementById("modal-streak");
    let streakArray = quizCards[currentIndex].streakHistory;
    // Class map for performance scores 0-3
    const scoreColorMap = {
        0: "text-empty",   // Unattempted / Failed
        1: "text-red",     // Slow / Weak (1)
        2: "text-yellow",  // Medium / Familiar (2)
        3: "text-green"    // Fast / Memorised (3)
    };

    // Tooltip descriptive text for recall performance
    const scoreLabelMap = {
        0: "No attempt yet",
        1: "Slow recall speed",
        2: "Medium recall speed",
        3: "Instant recall speed"
    };

    streakContainer.innerHTML = streakArray.map((score) => {
        const colorClass = scoreColorMap[score] || scoreColorMap[0];
        const labelText = scoreLabelMap[score] || scoreLabelMap[0];
        return `<i class="fa-solid fa-circle fs-4 ${colorClass}" title="${labelText}"></i>`;
    }).join("");


    // Show Bootstrap Modal
    const modalEl = document.getElementById("resultModal");
    if (modalEl) {
        const modalInstance = bootstrap.Modal.getOrCreateInstance(modalEl);
        modalInstance.show();
    }
    
}

/**
* Advances to the next question in the quiz or triggers the round completion modal
* if all cards in the session have been answered.
*/
function nextQuestion(){
    currentIndex++;
    
    if(currentIndex >= quizCards.length){
        showRoundComplete();
        return;
    }

    updateQuizScreen();
}

/**
* Stops the active timer and returns the user from the quiz screen to the start screen.
*/
function ExitQuiz(){
    clearInterval(timerInterval); // Stop Timer 
    const startScreen = document.getElementById("start-screen");
    const quizScreen = document.getElementById("quiz-screen");
    
    quizScreen.classList.add("d-none");
    startScreen.classList.remove("d-none");
}

/**
* Displays the Round Complete Bootstrap modal when all questions in the deck are finished.
*/
function showRoundComplete(){

    const modalEl = document.getElementById("roundCompleteModal");
    if (modalEl) {
        const modalInstance = bootstrap.Modal.getOrCreateInstance(modalEl);
        modalInstance.show();
    }
}