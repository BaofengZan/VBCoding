class CharacterLearningApp {
    constructor() {
        this.characters = [];
        this.currentCardIndex = 0;
        this.matchedPairs = 0;
        this.matchScore = 0;
        this.selectedCards = [];
        this.quizScore = 0;
        this.quizCurrentQuestion = 0;
        this.quizTotalQuestions = 10;
        this.matchTimerInterval = null;
        this.matchSeconds = 0;
        this.isQuizActive = false;
        
        this.canvas = null;
        this.ctx = null;
        this.isDrawing = false;
        this.lastX = 0;
        this.lastY = 0;
        this.strokeHistory = [];
        this.isHandwritingVisible = true;
        
        this.init();
    }

    async init() {
        await this.loadCharacters();
        this.setupEventListeners();
        this.updateFlashcard();
        this.updateTotalCards();
        this.setupHandwriting();
    }

    async loadCharacters() {
        try {
            const response = await fetch('characters.json');
            this.characters = await response.json();
            console.log('Loaded ' + this.characters.length + ' characters');
            this.updateFlashcard();
            this.updateTotalCards();
        } catch (error) {
            console.error('Error loading characters:', error);
            alert('无法加载生字数据，请刷新页面重试！');
        }
    }

    setupEventListeners() {
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchMode(e.target.dataset.mode);
            });
        });

        document.getElementById('prevCard').addEventListener('click', () => this.prevCard());
        document.getElementById('nextCard').addEventListener('click', () => this.nextCard());
        document.getElementById('shuffleCards').addEventListener('click', () => this.shuffleCards());
        document.getElementById('flipCard').addEventListener('click', () => this.flipCard());
        document.getElementById('flipCardBack').addEventListener('click', () => this.flipCard());
        document.getElementById('flashcard').addEventListener('click', () => this.flipCard());

        document.getElementById('startMatchingGame').addEventListener('click', () => this.startMatchingGame());
        document.getElementById('resetMatchingGame').addEventListener('click', () => this.resetMatchingGame());

        document.getElementById('startQuiz').addEventListener('click', () => this.startQuiz());
    }

    switchMode(mode) {
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.mode === mode) {
                btn.classList.add('active');
            }
        });

        document.querySelectorAll('.mode').forEach(m => {
            m.classList.remove('active');
        });

        document.getElementById(mode).classList.add('active');
    }

    updateTotalCards() {
        document.getElementById('totalCards').textContent = this.characters.length;
    }

    updateFlashcard() {
        const char = this.characters[this.currentCardIndex];
        document.getElementById('charDisplay').textContent = char.char;
        document.getElementById('pinyinDisplay').textContent = char.pinyin || '';
        document.getElementById('strokesDisplay').textContent = char.strokes + '画';
        document.getElementById('radicalDisplay').textContent = '部首: ' + char.radical;
        document.getElementById('structureDisplay').textContent = '结构: ' + char.structure;

        const wordsContainer = document.getElementById('wordsDisplay');
        wordsContainer.innerHTML = '';
        char.words.forEach(word => {
            const span = document.createElement('span');
            span.className = 'word-tag';
            span.textContent = word;
            wordsContainer.appendChild(span);
        });

        document.getElementById('currentIndex').textContent = this.currentCardIndex + 1;

        const flashcard = document.getElementById('flashcard');
        flashcard.classList.remove('flipped');

        this.updateHandwritingChar(char.char);
    }

    prevCard() {
        if (this.currentCardIndex > 0) {
            this.currentCardIndex--;
            this.updateFlashcard();
        }
    }

    nextCard() {
        if (this.currentCardIndex < this.characters.length - 1) {
            this.currentCardIndex++;
            this.updateFlashcard();
        }
    }

    shuffleCards() {
        for (let i = this.characters.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.characters[i], this.characters[j]] = [this.characters[j], this.characters[i]];
        }
        this.currentCardIndex = 0;
        this.updateFlashcard();
    }

    flipCard() {
        const flashcard = document.getElementById('flashcard');
        flashcard.classList.toggle('flipped');
    }

    startMatchingGame() {
        if (this.characters.length === 0) {
            alert('请等待数据加载完成！');
            return;
        }

        this.matchScore = 0;
        this.matchedPairs = 0;
        this.matchSeconds = 0;
        this.selectedCards = [];
        document.getElementById('matchScore').textContent = '0';
        document.getElementById('matchFeedback').textContent = '';
        document.getElementById('matchFeedback').className = 'match-feedback';

        this.startMatchTimer();
        this.generateMatchingCards();
    }

    startMatchTimer() {
        this.matchSeconds = 0;
        this.updateMatchTimerDisplay();

        if (this.matchTimerInterval) {
            clearInterval(this.matchTimerInterval);
        }

        this.matchTimerInterval = setInterval(() => {
            this.matchSeconds++;
            this.updateMatchTimerDisplay();
        }, 1000);
    }

    updateMatchTimerDisplay() {
        const minutes = Math.floor(this.matchSeconds / 60);
        const seconds = this.matchSeconds % 60;
        const minutesStr = minutes.toString().padStart(2, '0');
        const secondsStr = seconds.toString().padStart(2, '0');
        document.getElementById('matchTimer').textContent = minutesStr + ':' + secondsStr;
    }

    generateMatchingCards() {
        const grid = document.getElementById('matchingGrid');
        grid.innerHTML = '';

        const numPairs = 6;
        const selectedChars = this.getRandomCharacters(numPairs);
        const cards = [];

        const matchType = Math.floor(Math.random() * 3);

        if (matchType === 0) {
            selectedChars.forEach(char => {
                cards.push({
                    id: char.char,
                    type: 'char',
                    content: char.char,
                    matched: false
                });
                cards.push({
                    id: char.char,
                    type: 'word',
                    content: char.words[0],
                    matched: false
                });
            });
        } else if (matchType === 1) {
            const charsWithPinyin = this.characters.filter(c => c.pinyin && c.pinyin.length > 0);
            const shuffledChars = [...charsWithPinyin].sort(() => Math.random() - 0.5);
            selectedChars = shuffledChars.slice(0, numPairs);

            selectedChars.forEach(char => {
                cards.push({
                    id: char.char,
                    type: 'char',
                    content: char.char,
                    matched: false
                });
                cards.push({
                    id: char.char,
                    type: 'pinyin',
                    content: char.pinyin,
                    matched: false
                });
            });
        } else {
            const charsWithPinyin = this.characters.filter(c => c.pinyin && c.pinyin.length > 0);
            const shuffledChars = [...charsWithPinyin].sort(() => Math.random() - 0.5);
            selectedChars = shuffledChars.slice(0, numPairs);

            selectedChars.forEach(char => {
                cards.push({
                    id: char.char,
                    type: 'pinyin',
                    content: char.pinyin,
                    matched: false
                });
                cards.push({
                    id: char.char,
                    type: 'word',
                    content: char.words[0],
                    matched: false
                });
            });
        }

        this.shuffleArray(cards);

        cards.forEach((card, index) => {
            const cardElement = document.createElement('div');
            cardElement.className = 'match-card';
            cardElement.dataset.id = card.id;
            cardElement.dataset.index = index;
            cardElement.dataset.type = card.type;
            cardElement.textContent = card.content;
            cardElement.addEventListener('click', () => this.handleCardClick(cardElement, card));
            grid.appendChild(cardElement);
        });
    }

    getRandomCharacters(count) {
        const shuffled = [...this.characters].sort(() => Math.random() - 0.5);
        return shuffled.slice(0, count);
    }

    shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }

    handleCardClick(cardElement, cardData) {
        if (cardElement.classList.contains('matched') || this.selectedCards.length >= 2) {
            return;
        }

        if (this.selectedCards.includes(cardElement)) {
            return;
        }

        cardElement.classList.add('selected');
        this.selectedCards.push(cardElement);

        if (this.selectedCards.length === 2) {
            this.checkMatch();
        }
    }

    checkMatch() {
        const [card1, card2] = this.selectedCards;
        const id1 = card1.dataset.id;
        const id2 = card2.dataset.id;

        if (id1 === id2) {
            setTimeout(() => {
                card1.classList.remove('selected');
                card2.classList.remove('selected');
                card1.classList.add('matched');
                card2.classList.add('matched');

                this.matchedPairs++;
                this.matchScore += 10;
                document.getElementById('matchScore').textContent = this.matchScore;
                this.selectedCards = [];

                const feedback = document.getElementById('matchFeedback');
                feedback.textContent = '配对成功！';
                feedback.className = 'match-feedback correct';

                if (this.matchedPairs === 6) {
                    this.endMatchingGame();
                }
            }, 500);
        } else {
            setTimeout(() => {
                card1.classList.add('wrong');
                card2.classList.add('wrong');

                setTimeout(() => {
                    card1.classList.remove('selected', 'wrong');
                    card2.classList.remove('selected', 'wrong');
                    this.selectedCards = [];

                    const feedback = document.getElementById('matchFeedback');
                    feedback.textContent = '再试一次！';
                    feedback.className = 'match-feedback wrong';

                    setTimeout(() => {
                        feedback.textContent = '';
                        feedback.className = 'match-feedback';
                    }, 1500);
                }, 500);
            }, 500);
        }
    }

    endMatchingGame() {
        if (this.matchTimerInterval) {
            clearInterval(this.matchTimerInterval);
        }

        const feedback = document.getElementById('matchFeedback');
        const timerText = document.getElementById('matchTimer').textContent;
        feedback.innerHTML = '恭喜完成！<br>得分: ' + this.matchScore + '<br>用时: ' + timerText;
        feedback.className = 'match-feedback correct';
    }

    resetMatchingGame() {
        if (this.matchTimerInterval) {
            clearInterval(this.matchTimerInterval);
        }

        this.matchScore = 0;
        this.matchedPairs = 0;
        this.matchSeconds = 0;
        this.selectedCards = [];
        document.getElementById('matchScore').textContent = '0';
        document.getElementById('matchTimer').textContent = '00:00';
        document.getElementById('matchFeedback').textContent = '';
        document.getElementById('matchFeedback').className = 'match-feedback';

        const grid = document.getElementById('matchingGrid');
        grid.innerHTML = '<div class="game-placeholder">点击"开始游戏"开始配对游戏！</div>';
    }

    startQuiz() {
        if (this.characters.length === 0) {
            alert('请等待数据加载完成！');
            return;
        }

        this.quizScore = 0;
        this.quizCurrentQuestion = 0;
        this.isQuizActive = true;
        document.getElementById('quizScore').textContent = '0';
        document.getElementById('quizFeedback').textContent = '';
        document.getElementById('quizFeedback').className = 'quiz-feedback';

        this.showQuizQuestion();
    }

    showQuizQuestion() {
        if (this.quizCurrentQuestion >= this.quizTotalQuestions) {
            this.endQuiz();
            return;
        }

        const container = document.getElementById('quizContainer');
        container.innerHTML = '';

        const questionChar = this.characters[Math.floor(Math.random() * this.characters.length)];
        const correctWord = questionChar.words[Math.floor(Math.random() * questionChar.words.length)];

        const options = this.generateQuizOptions(correctWord, questionChar.char);

        const questionDiv = document.createElement('div');
        questionDiv.className = 'quiz-question';
        questionDiv.innerHTML = '<div class="char-display">' + questionChar.char + '</div><div class="question-text">这个字在哪个词语里？</div>';

        const optionsDiv = document.createElement('div');
        optionsDiv.className = 'quiz-options';

        options.forEach(option => {
            const optionBtn = document.createElement('div');
            optionBtn.className = 'quiz-option';
            optionBtn.textContent = option;
            optionBtn.dataset.correct = option === correctWord;
            optionBtn.addEventListener('click', () => this.handleQuizAnswer(optionBtn, questionChar.char));
            optionsDiv.appendChild(optionBtn);
        });

        container.appendChild(questionDiv);
        container.appendChild(optionsDiv);

        document.getElementById('quizProgress').textContent = this.quizCurrentQuestion + 1;
    }

    generateQuizOptions(correctOption, excludeChar) {
        const options = [correctOption];

        const allWords = this.characters
            .filter(c => c.char !== excludeChar)
            .flatMap(c => c.words);

        while (options.length < 4 && allWords.length > 0) {
            const randomIndex = Math.floor(Math.random() * allWords.length);
            const word = allWords[randomIndex];
            
            if (!options.includes(word)) {
                options.push(word);
            }
            
            allWords.splice(randomIndex, 1);
        }

        this.shuffleArray(options);
        return options;
    }

    shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }

    handleQuizAnswer(optionBtn, char) {
        if (!this.isQuizActive) {
            return;
        }

        const isCorrect = optionBtn.dataset.correct === 'true';
        const feedback = document.getElementById('quizFeedback');

        document.querySelectorAll('.quiz-option').forEach(opt => {
            opt.style.pointerEvents = 'none';
        });

        if (isCorrect) {
            optionBtn.classList.add('correct');
            this.quizScore += 10;
            document.getElementById('quizScore').textContent = this.quizScore;
            feedback.textContent = '正确！"' + char + '"是这个字';
            feedback.className = 'quiz-feedback correct';
        } else {
            optionBtn.classList.add('wrong');
            const correctOption = document.querySelector('.quiz-option[data-correct="true"]');
            if (correctOption) {
                correctOption.classList.add('correct');
            }
            feedback.textContent = '错了！答案已标出';
            feedback.className = 'quiz-feedback wrong';
        }

        setTimeout(() => {
            this.quizCurrentQuestion++;
            this.showQuizQuestion();
        }, 2000);
    }

    endQuiz() {
        this.isQuizActive = false;
        const container = document.getElementById('quizContainer');
        container.innerHTML = '<div class="quiz-question"><div class="char-display">🏆</div><div class="question-text">测验完成！</div><div style="font-size: 2em; margin: 30px 0; color: var(--primary-color);">得分: ' + this.quizScore + ' / ' + (this.quizTotalQuestions * 10) + '</div><button class="control-btn" onclick="app.startQuiz()" style="font-size: 1.2em; padding: 15px 40px;">再来一次</button></div>';

        const feedback = document.getElementById('quizFeedback');
        if (this.quizScore >= this.quizTotalQuestions * 10 * 0.8) {
            feedback.textContent = '太棒了！你是小天才！';
            feedback.className = 'quiz-feedback correct';
        } else if (this.quizScore >= this.quizTotalQuestions * 10 * 0.6) {
            feedback.textContent = '很好！继续加油！';
            feedback.className = 'quiz-feedback correct';
        } else {
            feedback.textContent = '继续努力，你能行的！';
            feedback.className = 'quiz-feedback correct';
        }
    }

    setupHandwriting() {
        this.canvas = document.getElementById('handwritingCanvas');
        this.ctx = this.canvas.getContext('2d');

        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());

        document.getElementById('clearCanvas').addEventListener('click', () => this.clearCanvas());
        document.getElementById('undoCanvas').addEventListener('click', () => this.undoLastStroke());
        document.getElementById('toggleHandwriting').addEventListener('click', () => this.toggleHandwriting());

        const canvasContainer = this.canvas.parentElement;
        const rect = canvasContainer.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;

        this.setupDrawingEvents();
    }

    resizeCanvas() {
        if (!this.canvas) return;

        const canvasContainer = this.canvas.parentElement;
        const rect = canvasContainer.getBoundingClientRect();

        this.canvas.width = rect.width;
        this.canvas.height = rect.height;

        this.setupDrawingStyle();
    }

    setupDrawingStyle() {
        this.ctx.strokeStyle = '#FF6B6B';
        this.ctx.lineWidth = 8;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
    }

    setupDrawingEvents() {
        this.canvas.addEventListener('mousedown', (e) => this.startDrawing(e));
        this.canvas.addEventListener('mousemove', (e) => this.draw(e));
        this.canvas.addEventListener('mouseup', () => this.stopDrawing());
        this.canvas.addEventListener('mouseout', () => this.stopDrawing());

        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.startDrawing(e.touches[0]);
        });
        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            this.draw(e.touches[0]);
        });
        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            this.stopDrawing();
        });
    }

    getCanvasCoordinates(event) {
        const rect = this.canvas.getBoundingClientRect();
        return {
            x: event.clientX - rect.left,
            y: event.clientY - rect.top
        };
    }

    startDrawing(event) {
        this.isDrawing = true;
        const coords = this.getCanvasCoordinates(event);
        this.lastX = coords.x;
        this.lastY = coords.y;

        this.setupDrawingStyle();

        this.strokeHistory.push({
            points: [{ x: coords.x, y: coords.y }]
        });
    }

    draw(event) {
        if (!this.isDrawing) return;

        const coords = this.getCanvasCoordinates(event);

        this.ctx.beginPath();
        this.ctx.moveTo(this.lastX, this.lastY);
        this.ctx.lineTo(coords.x, coords.y);
        this.ctx.stroke();

        this.lastX = coords.x;
        this.lastY = coords.y;

        if (this.strokeHistory.length > 0) {
            this.strokeHistory[this.strokeHistory.length - 1].points.push({
                x: coords.x,
                y: coords.y
            });
        }
    }

    stopDrawing() {
        this.isDrawing = false;
    }

    clearCanvas() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this.strokeHistory = [];
    }

    undoLastStroke() {
        if (this.strokeHistory.length === 0) return;

        this.strokeHistory.pop();

        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        this.strokeHistory.forEach(stroke => {
            if (stroke.points.length < 2) return;

            this.setupDrawingStyle();
            this.ctx.beginPath();
            this.ctx.moveTo(stroke.points[0].x, stroke.points[0].y);

            for (let i = 1; i < stroke.points.length; i++) {
                this.ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
            }

            this.ctx.stroke();
        });
    }

    toggleHandwriting() {
        this.isHandwritingVisible = !this.isHandwritingVisible;
        const section = document.getElementById('handwritingSection');
        section.classList.toggle('hidden', !this.isHandwritingVisible);

        const toggleBtn = document.getElementById('toggleHandwriting');
        if (this.isHandwritingVisible) {
            toggleBtn.textContent = '手写练习：隐藏';
            this.resizeCanvas();
        } else {
            toggleBtn.textContent = '手写练习：显示';
        }
    }

    updateHandwritingChar(char) {
        const charTrace = document.getElementById('charTrace');
        if (charTrace) {
            charTrace.textContent = char;
        }
        this.clearCanvas();
    }
}

const app = new CharacterLearningApp();
