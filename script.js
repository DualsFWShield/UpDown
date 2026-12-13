/**
 * UpDown (Escalier) - Compteur de Scores Professionnel
 * Moteur de jeu complet, gestion d'état réactive, validations strictes et export PDF
 */

document.addEventListener('DOMContentLoaded', () => {
    // --- Palette de Couleurs fixes par joueur ---
    const PLAYER_COLORS = [
        { primary: '#6366f1', light: '#e0e7ff', text: '#4338ca', name: 'Indigo' },
        { primary: '#10b981', light: '#d1fae5', text: '#065f46', name: 'Émeraude' },
        { primary: '#f59e0b', light: '#fef3c7', text: '#92400e', name: 'Ambre' },
        { primary: '#0ea5e9', light: '#e0f2fe', text: '#0369a1', name: 'Cyan' },
        { primary: '#a855f7', light: '#f3e8ff', text: '#6b21a8', name: 'Violet' },
        { primary: '#f43f5e', light: '#ffe4e6', text: '#9f1239', name: 'Rose' }
    ];

    // --- État de l'Application (Game State) ---
    let gameState = {
        players: [], // [{ id, name, color, score, contractsMade, contractsBroken, abandonsUsedAscent, abandonsUsedDescent, totalAbandons, reversalsUsed, bonusPoints, bidsHistory, tricksHistory, scoresChangeHistory, scoresAfterHistory }]
        numPlayers: 4,
        currentRound: 0,
        totalRounds: 20,
        roundCardSequence: [],
        currentDealerIndex: 0,
        currentPhase: 'bidding', // 'bidding' | 'tricks'
        roundHistory: [], // [{ roundNum, cards, dealerIndex, dealerName, bids, tricks, scoresChange, scoresAfter, reversalInfo }]
        gameOptions: {
            abandons: 0, // 0, 1, 3, 5
            bonus: false
        },
        peakRound: 9,
        distributionDirection: 'clockwise', // 'clockwise' | 'counter-clockwise'
        reversalInfoForRound: null, // { playerId, cost }
        currentRoundPlayerOrder: [], // [playerIndex, ...] qui joue quand
    };

    // --- Éléments du DOM ---
    const setupScreen = document.getElementById('setup-screen');
    const gameScreen = document.getElementById('game-screen');
    const endGameScreen = document.getElementById('end-game-screen');

    // Setup DOM
    const resumeBanner = document.getElementById('resume-banner');
    const resumeBannerDetails = document.getElementById('resume-banner-details');
    const loadGameBtn = document.getElementById('load-game-btn');
    const discardSavedGameBtn = document.getElementById('discard-saved-game-btn');
    const numPlayersSelect = document.getElementById('num-players');
    const numPlayersSegmented = document.getElementById('num-players-segmented');
    const playerNamesInputsDiv = document.getElementById('player-names-inputs');
    const optionBonusCheckbox = document.getElementById('option-bonus');
    const startGameBtn = document.getElementById('start-game-btn');
    const errorSetup = document.getElementById('error-setup');

    // Game HUD & Cards DOM
    const roundBadge = document.getElementById('round-badge');
    const phaseDirectionBadge = document.getElementById('phase-direction-badge');
    const distributionDirectionPill = document.getElementById('distribution-direction-pill');
    const distributionDirectionInfo = document.getElementById('distribution-direction-info');
    const hudProgressBar = document.getElementById('hud-progress-bar');
    const currentDealerSpan = document.getElementById('current-dealer');
    const currentPhaseDisplay = document.getElementById('current-phase-display');
    const cardsInRoundStat = document.getElementById('cards-in-round-stat');
    const cardHeroNumber = document.getElementById('card-hero-number');
    const roundTitle = document.getElementById('round-title');
    const roundSubtitle = document.getElementById('round-subtitle');

    // Bidding Phase DOM
    const biddingPhaseDiv = document.getElementById('bidding-phase');
    const bidsInputsDiv = document.getElementById('bids-inputs');
    const totalBidsSpan = document.getElementById('total-bids');
    const cardsInRoundDisplaySpan = document.getElementById('cards-in-round-display');
    const bidsStrategyBadge = document.getElementById('bids-strategy-badge');
    const submitBidsBtn = document.getElementById('submit-bids-btn');
    const errorBids = document.getElementById('error-bids');

    // Tricks Phase DOM
    const tricksPhaseDiv = document.getElementById('tricks-phase');
    const tricksInputsDiv = document.getElementById('tricks-inputs');
    const totalTricksMadeSpan = document.getElementById('total-tricks-made');
    const cardsInRoundDisplayTricksSpan = document.getElementById('cards-in-round-display-tricks');
    const tricksStrategyBadge = document.getElementById('tricks-strategy-badge');
    const submitTricksBtn = document.getElementById('submit-tricks-btn');
    const errorTricks = document.getElementById('error-tricks');

    // Leaderboard & Controls DOM
    const scoresTbody = document.getElementById('scores-tbody');
    const undoRoundBtn = document.getElementById('undo-round-btn');
    const cancelGameBtn = document.getElementById('cancel-game-btn');
    const openScoresheetBtn = document.getElementById('open-scoresheet-btn');

    // End Game DOM
    const winnerNameSpan = document.getElementById('winner-name');
    const podiumSection = document.getElementById('podium-section');
    const honorsContainer = document.getElementById('honors-container');
    const finalScoresTbody = document.getElementById('final-scores-tbody');
    const scoreEvolutionChartCtx = document.getElementById('score-evolution-chart')?.getContext('2d');
    const contractsChartCtx = document.getElementById('contracts-chart')?.getContext('2d');
    const exportPdfBtn = document.getElementById('export-pdf-btn');
    const endgameScoresheetBtn = document.getElementById('endgame-scoresheet-btn');
    const newGameBtn = document.getElementById('new-game-btn');

    // Modals & General DOM
    const scoresheetModal = document.getElementById('scoresheet-modal');
    const fullScoresheetThead = document.getElementById('full-scoresheet-thead');
    const fullScoresheetTbody = document.getElementById('full-scoresheet-tbody');
    const rulesModal = document.getElementById('rules-modal');
    const quickRulesBtn = document.getElementById('quick-rules-btn');
    const confirmModal = document.getElementById('confirm-modal');
    const confirmModalTitle = document.getElementById('confirm-modal-title');
    const confirmModalMessage = document.getElementById('confirm-modal-message');
    const confirmModalCancelBtn = document.getElementById('confirm-modal-cancel-btn');
    const confirmModalOkBtn = document.getElementById('confirm-modal-ok-btn');
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    const brandHomeBtn = document.getElementById('brand-home-btn');

    // Dev / Test Toolbar DOM
    const devToolbar = document.getElementById('dev-toolbar');
    const devToolsToggleBtn = document.getElementById('dev-tools-toggle-btn');
    const closeDevToolsBtn = document.getElementById('close-dev-tools-btn');
    const createTestGameBtn = document.getElementById('create-test-game-btn');
    const autoFillScoresBtn = document.getElementById('auto-fill-scores-btn');
    const simulateToEndBtn = document.getElementById('simulate-to-end-btn');

    // Chart Instances
    let scoreEvolutionChartInstance = null;
    let contractsChartInstance = null;

    // --- Toast Notifications ---
    function showToast(message, type = 'info', duration = 3200) {
        const container = document.getElementById('toast-container');
        if (!container) return;
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        let icon = 'info-circle';
        if (type === 'success') icon = 'check-circle';
        if (type === 'warning') icon = 'exclamation-triangle';
        if (type === 'danger') icon = 'times-circle';

        toast.innerHTML = `<i class="fas fa-${icon}"></i> <span>${message}</span>`;
        container.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateX(20px)';
            setTimeout(() => toast.remove(), 250);
        }, duration);
    }

    // --- Custom Modal Confirm Dialog ---
    function showConfirmDialog(title, message, okText = 'Confirmer', okColorClass = 'btn-danger') {
        return new Promise((resolve) => {
            confirmModalTitle.innerHTML = `<i class="fas fa-question-circle" style="color: var(--warning);"></i> ${title}`;
            confirmModalMessage.textContent = message;
            confirmModalOkBtn.textContent = okText;
            confirmModalOkBtn.className = `btn ${okColorClass}`;

            const cleanup = () => {
                confirmModal.classList.remove('active');
                confirmModalOkBtn.removeEventListener('click', onOk);
                confirmModalCancelBtn.removeEventListener('click', onCancel);
            };

            const onOk = () => { cleanup(); resolve(true); };
            const onCancel = () => { cleanup(); resolve(false); };

            confirmModalOkBtn.addEventListener('click', onOk);
            confirmModalCancelBtn.addEventListener('click', onCancel);
            confirmModal.classList.add('active');
        });
    }

    // --- Navigation et Écrans ---
    function showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active-screen'));
        const screen = document.getElementById(screenId);
        if (screen) {
            screen.classList.add('active-screen');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }

    // --- Sauvegarde & Restauration LocalStorage ---
    const STORAGE_KEY = 'escalierGameState_v2';

    function syncUpDownNativeWidget() {
        try {
            const plugin = window.Capacitor?.Plugins?.DFWWidget;
            if (!plugin?.updateWidget) return;
            const players = Array.isArray(gameState.players) ? gameState.players : [];
            const hasActive = players.length > 0 && gameState.currentRound < gameState.totalRounds;
            const roundNum = hasActive ? (gameState.currentRound + 1) : 1;
            const cards = Array.isArray(gameState.roundCardSequence) && gameState.roundCardSequence[gameState.currentRound]
                ? gameState.roundCardSequence[gameState.currentRound]
                : 1;
            const sorted = [...players].sort((a, b) => (b.score || 0) - (a.score || 0));
            const phaseLabel = hasActive
                ? (gameState.currentPhase === 'tricks' ? 'Plis' : 'Enchères')
                : 'Prêt';

            plugin.updateWidget({
                roundLabel: hasActive ? `Manche ${roundNum}/${gameState.totalRounds}` : 'Aucune manche active',
                roundShort: `R${roundNum}`,
                phaseLabel: hasActive ? `${phaseLabel} · ${cards} cartes` : 'Prêt',
                cardsCount: String(cards),
                topScore: sorted[0] ? String(sorted[0].score || 0) : '0',
                leaderLine: sorted[0] ? `1er : ${sorted[0].name} (${sorted[0].score || 0} pts)` : 'Lancez une partie dans UpDown',
                playersLine: sorted.slice(0, 3).map((p) => `${p.name} ${p.score || 0}`).join(' · ') || 'Touchez pour ouvrir UpDown'
            }).catch(() => {});
        } catch (_) {}
    }

    function saveGameState() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(gameState));
            checkExistingGameBanner();
            syncUpDownNativeWidget();
        } catch (e) {
            console.error("Erreur lors de la sauvegarde :", e);
        }
    }

    function loadGameState() {
        try {
            const savedState = localStorage.getItem(STORAGE_KEY);
            if (savedState) {
                gameState = JSON.parse(savedState);
                syncUpDownNativeWidget();
                return true;
            }
        } catch (e) {
            console.error("Erreur chargement :", e);
        }
        return false;
    }

    function clearGameState() {
        localStorage.removeItem(STORAGE_KEY);
        checkExistingGameBanner();
    }

    function checkExistingGameBanner() {
        const savedState = localStorage.getItem(STORAGE_KEY);
        if (savedState) {
            try {
                const parsed = JSON.parse(savedState);
                if (parsed.players && parsed.players.length > 0 && parsed.currentRound < parsed.totalRounds) {
                    resumeBanner.style.display = 'flex';
                    const roundNum = parsed.currentRound + 1;
                    const names = parsed.players.map(p => p.name).join(', ');
                    resumeBannerDetails.textContent = `Manche ${roundNum} / ${parsed.totalRounds} • ${parsed.players.length} Joueurs (${names})`;
                    return;
                }
            } catch (e) {}
        }
        resumeBanner.style.display = 'none';
    }

    // --- Gestion du Thème Sombre / Clair ---
    function applyTheme(theme) {
        if (theme === 'dark') {
            document.body.classList.add('dark-mode');
            themeToggleBtn.innerHTML = '<i class="fas fa-sun"></i>';
        } else {
            document.body.classList.remove('dark-mode');
            themeToggleBtn.innerHTML = '<i class="fas fa-moon"></i>';
        }
        // Mise à jour de Chart.js si actif
        if (scoreEvolutionChartInstance || contractsChartInstance) {
            generateCharts();
        }
    }

    const savedTheme = localStorage.getItem('theme') || 'dark';
    applyTheme(savedTheme);

    themeToggleBtn.addEventListener('click', () => {
        const isDark = document.body.classList.toggle('dark-mode');
        const newTheme = isDark ? 'dark' : 'light';
        localStorage.setItem('theme', newTheme);
        applyTheme(newTheme);
    });

    // --- Configuration des Joueurs (Setup) ---
    function generatePlayerNameInputs() {
        const count = parseInt(numPlayersSelect.value, 10);

        // Sauvegarder les noms éventuellement déjà saisis par l'utilisateur pour ne pas les effacer
        const existingValues = [];
        playerNamesInputsDiv.querySelectorAll('input[type="text"]').forEach(inp => {
            existingValues.push(inp.value);
        });

        playerNamesInputsDiv.innerHTML = '';

        for (let i = 0; i < count; i++) {
            const colorObj = PLAYER_COLORS[i % PLAYER_COLORS.length];
            const currentVal = existingValues[i] || '';
            const initialBadge = currentVal ? currentVal.trim().charAt(0).toUpperCase() : `${i + 1}`;

            const card = document.createElement('div');
            card.className = 'player-input-card';
            card.innerHTML = `
                <div class="player-avatar-badge" style="background: ${colorObj.primary};">
                    ${initialBadge}
                </div>
                <div class="player-input-field">
                    <label>Joueur ${i + 1}</label>
                    <input type="text" id="player-input-${i}" value="${currentVal}" placeholder="Joueur ${i + 1}" maxlength="18">
                </div>
            `;
            playerNamesInputsDiv.appendChild(card);

            const input = card.querySelector('input');
            const avatar = card.querySelector('.player-avatar-badge');
            input.addEventListener('input', () => {
                const val = input.value.trim();
                avatar.textContent = val ? val.charAt(0).toUpperCase() : `${i + 1}`;
            });
        }
    }

    // Segmented Buttons (Player count)
    numPlayersSegmented.querySelectorAll('.segmented-option').forEach(option => {
        option.addEventListener('click', () => {
            numPlayersSegmented.querySelectorAll('.segmented-option').forEach(o => o.classList.remove('active'));
            option.classList.add('active');
            const val = option.dataset.value;
            numPlayersSelect.value = val;
            generatePlayerNameInputs();
        });
    });

    // Option Abandons Radio Cards
    document.querySelectorAll('.option-radio-card').forEach(card => {
        card.addEventListener('click', () => {
            document.querySelectorAll('.option-radio-card').forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            const radio = card.querySelector('input[type="radio"]');
            if (radio) {
                radio.checked = true;
                const isQuintuple = radio.value === "5";
                optionBonusCheckbox.disabled = !isQuintuple;
                if (!isQuintuple) {
                    optionBonusCheckbox.checked = false;
                }
            }
        });
    });

    // Lancement d'une nouvelle partie
    startGameBtn.addEventListener('click', initializeNewGame);

    function initializeNewGame() {
        errorSetup.textContent = '';
        const count = parseInt(numPlayersSelect.value, 10);
        const nameInputs = playerNamesInputsDiv.querySelectorAll('input[type="text"]');

        const players = [];
        let hasError = false;

        nameInputs.forEach((input, index) => {
            const cleanName = input.value.trim() || `Joueur ${index + 1}`;
            const colorObj = PLAYER_COLORS[index % PLAYER_COLORS.length];
            players.push({
                id: index,
                name: cleanName,
                color: colorObj.primary,
                score: 0,
                contractsMade: 0,
                contractsBroken: 0,
                abandonsUsedAscent: 0,
                abandonsUsedDescent: 0,
                totalAbandons: 0,
                reversalsUsed: 0,
                bonusPoints: 0,
                bidsHistory: [],
                tricksHistory: [],
                scoresChangeHistory: [],
                scoresAfterHistory: []
            });
        });

        const abandonChoice = parseInt(document.querySelector('input[name="abandon-option"]:checked').value, 10);
        const bonusActive = optionBonusCheckbox.checked && (abandonChoice === 5);

        // Sequence de cartes : 1 -> maxCards -> 1
        const maxCards = (count <= 5) ? 10 : 8;
        const sequence = [];
        for (let i = 1; i <= maxCards; i++) sequence.push(i);
        for (let i = maxCards; i >= 1; i--) sequence.push(i);

        gameState = {
            players,
            numPlayers: count,
            currentRound: 0,
            totalRounds: sequence.length,
            roundCardSequence: sequence,
            currentDealerIndex: count - 1, // Le donneur initial est le dernier, ainsi Joueur 0 parle en premier
            currentPhase: 'bidding',
            roundHistory: [],
            gameOptions: {
                abandons: abandonChoice,
                bonus: bonusActive
            },
            peakRound: maxCards - 1,
            distributionDirection: 'clockwise',
            reversalInfoForRound: null,
            currentRoundPlayerOrder: []
        };

        saveGameState();
        startGameUI();
        showToast("Partie commencée ! Bonne chance !", "success");
    }

    // Reprendre une partie sauvegardée
    loadGameBtn.addEventListener('click', () => {
        if (loadGameState()) {
            startGameUI(true);
            showToast("Partie restaurée avec succès.", "success");
        }
    });

    discardSavedGameBtn.addEventListener('click', async () => {
        const ok = await showConfirmDialog("Effacer la partie", "Voulez-vous vraiment supprimer définitivement la partie en cours sauvegardée ?");
        if (ok) {
            clearGameState();
            showToast("Partie sauvegardée effacée.", "info");
        }
    });

    // --- Moteur de Jeu & Phases ---
    function startGameUI(isResuming = false) {
        showScreen('game-screen');

        if (isResuming && gameState.currentPhase === 'tricks') {
            setupTricksPhase();
        } else {
            setupBiddingPhase();
        }
        updateLiveScoreboard();
    }

    function updateHudInfo() {
        const currentCards = gameState.roundCardSequence[gameState.currentRound];
        const roundNum = gameState.currentRound + 1;
        const isAscent = gameState.currentRound <= gameState.peakRound;

        roundBadge.textContent = `Manche ${roundNum} / ${gameState.totalRounds}`;
        phaseDirectionBadge.textContent = isAscent ? '↗ Montée' : '↘ Descente';
        phaseDirectionBadge.className = `badge ${isAscent ? 'badge-primary' : 'badge-warning'}`;

        const isClockwise = gameState.distributionDirection === 'clockwise';
        distributionDirectionInfo.textContent = isClockwise ? 'Sens horaire' : 'Sens anti-horaire';
        distributionDirectionPill.className = `direction-indicator ${isClockwise ? '' : 'reversed'}`;
        distributionDirectionPill.querySelector('i').className = isClockwise ? 'fas fa-rotate-right' : 'fas fa-rotate-left';

        // Barre de progression
        const progressPct = Math.round((gameState.currentRound / gameState.totalRounds) * 100);
        hudProgressBar.style.width = `${Math.max(5, progressPct)}%`;

        // Donneur & Infos
        const currentDealer = gameState.players[gameState.currentDealerIndex];
        currentDealerSpan.textContent = currentDealer ? currentDealer.name : '-';
        currentDealerSpan.style.color = currentDealer ? currentDealer.color : 'inherit';

        currentPhaseDisplay.textContent = gameState.currentPhase === 'bidding' ? 'Annonces' : 'Levées';
        cardsInRoundStat.textContent = `${currentCards} carte${currentCards > 1 ? 's' : ''}`;

        // Héro des cartes
        cardHeroNumber.textContent = currentCards;
        roundTitle.textContent = `Manche ${roundNum} (${currentCards} carte${currentCards > 1 ? 's' : ''})`;
        roundSubtitle.textContent = `Chaque joueur reçoit ${currentCards} carte${currentCards > 1 ? 's' : ''}. Distribution par ${currentDealer ? currentDealer.name : '-'}.`;
    }

    // --- Phase 1 : Annonces (Bidding) ---
    function setupBiddingPhase() {
        gameState.currentPhase = 'bidding';
        gameState.reversalInfoForRound = null;
        updateHudInfo();

        const currentCards = gameState.roundCardSequence[gameState.currentRound];
        cardsInRoundDisplaySpan.textContent = currentCards;
        bidsInputsDiv.innerHTML = '';
        errorBids.textContent = '';

        // Premier joueur à parler : joueur après le donneur selon le sens
        const step = (gameState.distributionDirection === 'clockwise') ? 1 : -1;
        const firstBidderIndex = ((gameState.currentDealerIndex + step) % gameState.numPlayers + gameState.numPlayers) % gameState.numPlayers;

        // Ordre de parole complet (qui joue quand)
        const playerOrder = [];
        for (let i = 0; i < gameState.numPlayers; i++) {
            const idx = ((firstBidderIndex + i * step) % gameState.numPlayers + gameState.numPlayers) % gameState.numPlayers;
            playerOrder.push(idx);
        }
        gameState.currentRoundPlayerOrder = playerOrder;

        const isAscent = gameState.currentRound <= gameState.peakRound;
        const maxAbandons = gameState.gameOptions.abandons;

        playerOrder.forEach((playerIndex, orderPosition) => {
            const player = gameState.players[playerIndex];
            const abandonsUsed = isAscent ? player.abandonsUsedAscent : player.abandonsUsedDescent;
            const abandonsLeft = maxAbandons - abandonsUsed;

            const row = document.createElement('div');
            row.className = `round-player-row ${orderPosition === 0 ? 'is-parole' : ''}`;
            row.id = `bid-row-player-${playerIndex}`;

            let actionsHTML = '';
            if (maxAbandons > 0) {
                // Abandon standard (coût 1)
                if (abandonsLeft >= 1) {
                    actionsHTML += `
                        <label class="action-checkbox-pill" id="lbl-abandon-${playerIndex}">
                            <input type="checkbox" class="abandon-cb" id="abandon-player-${playerIndex}" data-player-id="${playerIndex}">
                            <span>Abandonner (${abandonsLeft} restants)</span>
                        </label>
                    `;
                }

                // Inversion (coût 2)
                if (abandonsLeft >= 2) {
                    actionsHTML += `
                        <label class="action-checkbox-pill" id="lbl-reverse-cost2-${playerIndex}">
                            <input type="checkbox" class="reverse-cb" data-player-id="${playerIndex}" data-cost="2" id="reverse-cost2-${playerIndex}">
                            <span>Inverser (coût 2)</span>
                        </label>
                    `;
                }

                // Inversion + Abandon (coût 3)
                if (abandonsLeft >= 3) {
                    actionsHTML += `
                        <label class="action-checkbox-pill" id="lbl-reverse-cost3-${playerIndex}">
                            <input type="checkbox" class="reverse-cb" data-player-id="${playerIndex}" data-cost="3" id="reverse-cost3-${playerIndex}">
                            <span>Inverser + Abandon (coût 3)</span>
                        </label>
                    `;
                }
            }

            // Génération de boutons de sélection rapide pour toutes les manches (0 à currentCards)
            let quickChipsHTML = '<div class="quick-chips-row">';
            for (let c = 0; c <= currentCards; c++) {
                const isActive = (c === 0);
                quickChipsHTML += `<div class="quick-chip ${isActive ? 'active' : ''}" data-player-id="${playerIndex}" data-value="${c}">${c}</div>`;
            }
            quickChipsHTML += '</div>';

            row.innerHTML = `
                <div class="player-row-profile">
                    <span class="parole-diamond" style="visibility: ${orderPosition === 0 ? 'visible' : 'hidden'};">♦</span>
                    <div class="player-avatar-badge" style="background: ${player.color};">
                        ${player.name.charAt(0).toUpperCase()}
                    </div>
                    <div class="player-row-name-block">
                        <span class="player-row-name">${player.name}</span>
                        <span class="player-row-score-badge">Score: <strong>${player.score}</strong></span>
                    </div>
                </div>

                <div style="display: flex; flex-direction: column; align-items: center;">
                    <div class="stepper-container">
                        <button type="button" class="stepper-btn stepper-btn-minus" data-target="bid-player-${playerIndex}">−</button>
                        <input type="number" id="bid-player-${playerIndex}" class="stepper-input" min="0" max="${currentCards}" value="0" data-player-id="${playerIndex}">
                        <button type="button" class="stepper-btn stepper-btn-plus" data-target="bid-player-${playerIndex}" data-max="${currentCards}">+</button>
                    </div>
                    ${quickChipsHTML}
                </div>

                <div class="player-row-actions">
                    ${actionsHTML}
                </div>
            `;

            bidsInputsDiv.appendChild(row);
        });

        // Liaison des écouteurs Stepper (- / +)
        bidsInputsDiv.querySelectorAll('.stepper-btn-minus').forEach(btn => {
            btn.addEventListener('click', () => {
                const input = document.getElementById(btn.dataset.target);
                if (input && !input.disabled) {
                    const cur = parseInt(input.value, 10) || 0;
                    input.value = Math.max(0, cur - 1);
                    updateTotalBids();
                }
            });
        });

        bidsInputsDiv.querySelectorAll('.stepper-btn-plus').forEach(btn => {
            btn.addEventListener('click', () => {
                const input = document.getElementById(btn.dataset.target);
                const max = parseInt(btn.dataset.max, 10);
                if (input && !input.disabled) {
                    const cur = parseInt(input.value, 10) || 0;
                    input.value = Math.min(max, cur + 1);
                    updateTotalBids();
                }
            });
        });

        // Quick Chips
        bidsInputsDiv.querySelectorAll('.quick-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                const pid = chip.dataset.playerId;
                const input = document.getElementById(`bid-player-${pid}`);
                if (input && !input.disabled) {
                    input.value = chip.dataset.value;
                    updateTotalBids();
                }
            });
        });

        // Inputs numériques directs
        bidsInputsDiv.querySelectorAll('.stepper-input').forEach(input => {
            input.addEventListener('input', () => {
                let val = parseInt(input.value, 10);
                if (isNaN(val)) val = 0;
                if (val < 0) input.value = 0;
                if (val > currentCards) input.value = currentCards;
                updateTotalBids();
            });
        });

        // Écouteurs Abandons & Inversions
        bidsInputsDiv.querySelectorAll('.abandon-cb').forEach(cb => cb.addEventListener('change', handleAbandonChange));
        bidsInputsDiv.querySelectorAll('.reverse-cb').forEach(cb => cb.addEventListener('change', handleReverseChange));

        updateTotalBids();
        enforceRoundLimits();

        biddingPhaseDiv.style.display = 'block';
        tricksPhaseDiv.style.display = 'none';
        undoRoundBtn.style.display = gameState.currentRound > 0 ? 'inline-flex' : 'none';
    }

    function handleReverseChange(event) {
        const reverseCb = event.target;
        const playerId = parseInt(reverseCb.dataset.playerId, 10);
        const cost = parseInt(reverseCb.dataset.cost, 10);

        // Désélectionner les autres options d'inversion pour le même joueur
        bidsInputsDiv.querySelectorAll(`.reverse-cb[data-player-id="${playerId}"]`).forEach(cb => {
            if (cb !== reverseCb) {
                cb.checked = false;
                const lbl = cb.closest('.action-checkbox-pill');
                if (lbl) lbl.classList.remove('checked');
            }
        });

        const pill = reverseCb.closest('.action-checkbox-pill');

        if (reverseCb.checked) {
            if (pill) pill.classList.add('checked');
            gameState.reversalInfoForRound = { playerId, cost };

            // Verrouiller les inversions des autres joueurs
            bidsInputsDiv.querySelectorAll('.reverse-cb').forEach(cb => {
                if (parseInt(cb.dataset.playerId, 10) !== playerId) {
                    cb.checked = false;
                    cb.disabled = true;
                    const l = cb.closest('.action-checkbox-pill');
                    if (l) { l.classList.remove('checked'); l.classList.add('disabled'); }
                }
            });

            // Si coût 3 (Inversion + Abandon), cocher et verrouiller l'abandon du joueur
            const abandonCb = document.getElementById(`abandon-player-${playerId}`);
            if (cost === 3 && abandonCb) {
                abandonCb.checked = true;
                abandonCb.disabled = true;
                const row = document.getElementById(`bid-row-player-${playerId}`);
                if (row) row.classList.add('is-abandoned');
                const inp = document.getElementById(`bid-player-${playerId}`);
                if (inp) { inp.value = "0"; inp.disabled = true; }
                const lbl = abandonCb.closest('.action-checkbox-pill');
                if (lbl) { lbl.classList.add('abandon-active'); lbl.classList.add('disabled'); }
            }
            showToast(`Sens inversé par ${gameState.players[playerId].name} (Coût : ${cost} abandons)`, "info");
        } else {
            if (pill) pill.classList.remove('checked');
            gameState.reversalInfoForRound = null;

            // Déverrouiller les inversions des autres joueurs
            bidsInputsDiv.querySelectorAll('.reverse-cb').forEach(cb => {
                cb.disabled = false;
                const l = cb.closest('.action-checkbox-pill');
                if (l) l.classList.remove('disabled');
            });

            // Si combo 3 annulé, déverrouiller l'abandon
            const abandonCb = document.getElementById(`abandon-player-${playerId}`);
            if (cost === 3 && abandonCb) {
                abandonCb.checked = false;
                abandonCb.disabled = false;
                const row = document.getElementById(`bid-row-player-${playerId}`);
                if (row) row.classList.remove('is-abandoned');
                const inp = document.getElementById(`bid-player-${playerId}`);
                if (inp) inp.disabled = false;
                const lbl = abandonCb.closest('.action-checkbox-pill');
                if (lbl) { lbl.classList.remove('abandon-active'); lbl.classList.remove('disabled'); }
            }
        }

        updateTotalBids();
        enforceRoundLimits();
    }

    function handleAbandonChange(event) {
        const abandonCb = event.target;
        const playerId = parseInt(abandonCb.dataset.playerId, 10);
        const input = document.getElementById(`bid-player-${playerId}`);
        const row = document.getElementById(`bid-row-player-${playerId}`);
        const pill = abandonCb.closest('.action-checkbox-pill');

        // Empêcher de décocher si verrouillé par un combo inversion coût 3
        if (!abandonCb.checked && gameState.reversalInfoForRound?.playerId === playerId && gameState.reversalInfoForRound?.cost === 3) {
            abandonCb.checked = true;
            return;
        }

        if (abandonCb.checked) {
            if (input) { input.disabled = true; input.value = "0"; }
            if (row) row.classList.add('is-abandoned');
            if (pill) pill.classList.add('abandon-active');
        } else {
            if (input) input.disabled = false;
            if (row) row.classList.remove('is-abandoned');
            if (pill) pill.classList.remove('abandon-active');
        }

        updateTotalBids();
        enforceRoundLimits();
    }

    function enforceRoundLimits() {
        let abandonedCount = 0;
        bidsInputsDiv.querySelectorAll('.abandon-cb:checked').forEach(() => abandonedCount++);

        // Règle : Au moins 2 joueurs doivent rester actifs
        const minActiveRequired = 2;
        const remainingActive = gameState.numPlayers - abandonedCount;

        if (remainingActive <= minActiveRequired) {
            // Désactiver les cases abandon non cochées
            bidsInputsDiv.querySelectorAll('.abandon-cb:not(:checked)').forEach(cb => {
                cb.disabled = true;
                const l = cb.closest('.action-checkbox-pill');
                if (l) l.classList.add('disabled');
            });
            // Désactiver également les combos inverser + abandon non cochés
            bidsInputsDiv.querySelectorAll('.reverse-cb[data-cost="3"]:not(:checked)').forEach(cb => {
                cb.disabled = true;
                const l = cb.closest('.action-checkbox-pill');
                if (l) l.classList.add('disabled');
            });
        } else {
            // Réactiver les abandons autorisés
            bidsInputsDiv.querySelectorAll('.abandon-cb').forEach(cb => {
                const pid = parseInt(cb.dataset.playerId, 10);
                const isComboLocked = gameState.reversalInfoForRound?.playerId === pid && gameState.reversalInfoForRound?.cost === 3;
                if (!isComboLocked) {
                    cb.disabled = false;
                    const l = cb.closest('.action-checkbox-pill');
                    if (l) l.classList.remove('disabled');
                }
            });
            // Réactiver les combos 3 sauf si une inversion est déjà verrouillée
            bidsInputsDiv.querySelectorAll('.reverse-cb[data-cost="3"]').forEach(cb => {
                const pid = parseInt(cb.dataset.playerId, 10);
                const canEnable = !gameState.reversalInfoForRound || gameState.reversalInfoForRound.playerId === pid;
                if (canEnable) {
                    cb.disabled = false;
                    const l = cb.closest('.action-checkbox-pill');
                    if (l) l.classList.remove('disabled');
                }
            });
        }
    }

    function updateTotalBids() {
        let total = 0;
        bidsInputsDiv.querySelectorAll('.stepper-input:not(:disabled)').forEach(input => {
            total += parseInt(input.value, 10) || 0;
        });
        totalBidsSpan.textContent = total;

        const currentCards = gameState.roundCardSequence[gameState.currentRound];
        bidsStrategyBadge.classList.remove('over', 'under', 'exact');

        if (total > currentCards) {
            bidsStrategyBadge.classList.add('over');
            bidsStrategyBadge.innerHTML = `<i class="fas fa-arrow-trend-up"></i> Total : <strong>${total}</strong> / ${currentCards} (Sur-contrat +${total - currentCards})`;
        } else if (total < currentCards) {
            bidsStrategyBadge.classList.add('under');
            bidsStrategyBadge.innerHTML = `<i class="fas fa-arrow-trend-down"></i> Total : <strong>${total}</strong> / ${currentCards} (Sous-contrat -${currentCards - total})`;
        } else {
            bidsStrategyBadge.classList.add('exact');
            bidsStrategyBadge.innerHTML = `<i class="fas fa-scale-balanced"></i> Total : <strong>${total}</strong> / ${currentCards} (Contrat Exact)`;
        }

        // Mise à jour de la puce active (quick chip) pour chaque joueur
        bidsInputsDiv.querySelectorAll('.round-player-row').forEach(row => {
            const input = row.querySelector('.stepper-input');
            if (input) {
                const val = input.value;
                row.querySelectorAll('.quick-chip').forEach(chip => {
                    chip.classList.toggle('active', chip.dataset.value === val);
                });
            }
        });
    }

    // Validation des Annonces
    submitBidsBtn.addEventListener('click', () => {
        errorBids.textContent = '';
        const currentCards = gameState.roundCardSequence[gameState.currentRound];
        const currentBids = {};
        const abandonedPlayerIds = new Set();

        bidsInputsDiv.querySelectorAll('.abandon-cb:checked').forEach(cb => {
            abandonedPlayerIds.add(parseInt(cb.dataset.playerId, 10));
        });

        // Vérification de la contrainte des 2 joueurs actifs
        if (gameState.players.length - abandonedPlayerIds.size < 2) {
            errorBids.textContent = "Au moins deux joueurs doivent participer activement à la manche.";
            showToast("Au moins deux joueurs doivent jouer la manche.", "danger");
            return;
        }

        let allValid = true;
        gameState.players.forEach((player, pIndex) => {
            if (abandonedPlayerIds.has(pIndex)) {
                currentBids[player.name] = 'A';
            } else {
                const input = document.getElementById(`bid-player-${pIndex}`);
                const val = parseInt(input.value, 10);
                if (isNaN(val) || val < 0 || val > currentCards) {
                    allValid = false;
                }
                currentBids[player.name] = val;
            }
        });

        if (!allValid) {
            errorBids.textContent = `Toutes les annonces doivent être comprises entre 0 et ${currentCards}.`;
            return;
        }

        const isAscent = gameState.currentRound <= gameState.peakRound;

        // Application de l'inversion si validée
        if (gameState.reversalInfoForRound) {
            const { playerId, cost } = gameState.reversalInfoForRound;
            const revPlayer = gameState.players[playerId];
            revPlayer.reversalsUsed++;
            revPlayer.totalAbandons += cost;
            if (isAscent) revPlayer.abandonsUsedAscent += cost;
            else revPlayer.abandonsUsedDescent += cost;

            // Inversion effective de la direction
            gameState.distributionDirection = (gameState.distributionDirection === 'clockwise') ? 'counter-clockwise' : 'clockwise';
        }

        // Décompte des abandons normaux (sauf combo coût 3 déjà compté ci-dessus)
        abandonedPlayerIds.forEach(pId => {
            const isCombo = gameState.reversalInfoForRound && gameState.reversalInfoForRound.playerId === pId && gameState.reversalInfoForRound.cost === 3;
            if (!isCombo) {
                const p = gameState.players[pId];
                p.totalAbandons++;
                if (isAscent) p.abandonsUsedAscent++;
                else p.abandonsUsedDescent++;
            }
        });

        // Enregistrement des données de manche
        gameState.roundHistory[gameState.currentRound] = {
            roundNum: gameState.currentRound + 1,
            cards: currentCards,
            dealerIndex: gameState.currentDealerIndex,
            dealerName: gameState.players[gameState.currentDealerIndex].name,
            bids: currentBids,
            tricks: null,
            scoresChange: null,
            scoresAfter: null,
            reversalInfo: gameState.reversalInfoForRound
        };

        saveGameState();
        setupTricksPhase();
        showToast("Annonces enregistrées. Début de la phase des plis !", "success");
    });

    // --- Phase 2 : Levées Réalisées (Tricks) ---
    function setupTricksPhase() {
        gameState.currentPhase = 'tricks';
        updateHudInfo();

        const currentCards = gameState.roundCardSequence[gameState.currentRound];
        const roundData = gameState.roundHistory[gameState.currentRound];
        const bidsForRound = roundData ? roundData.bids : {};

        cardsInRoundDisplayTricksSpan.textContent = currentCards;
        tricksInputsDiv.innerHTML = '';
        errorTricks.textContent = '';

        // Ordre des joueurs pour les levées : strictement identique à la phase d'annonces (qui joue quand)
        const playerOrder = (gameState.currentRoundPlayerOrder && gameState.currentRoundPlayerOrder.length === gameState.numPlayers)
            ? gameState.currentRoundPlayerOrder
            : (() => {
                const order = [];
                const step = (gameState.distributionDirection === 'clockwise') ? 1 : -1;
                const first = ((gameState.currentDealerIndex + step) % gameState.numPlayers + gameState.numPlayers) % gameState.numPlayers;
                for (let i = 0; i < gameState.numPlayers; i++) {
                    order.push(((first + i * step) % gameState.numPlayers + gameState.numPlayers) % gameState.numPlayers);
                }
                return order;
            })();

        const firstPlayerIndex = playerOrder[0];
        const starter = gameState.players[firstPlayerIndex];

        const tricksSubtitle = document.getElementById('tricks-phase-subtitle');
        if (tricksSubtitle && starter) {
            tricksSubtitle.innerHTML = `Indiquez les plis remportés. Premier à jouer (entame) : <strong style="color: var(--warning);">${starter.name}</strong> <span class="parole-diamond">♦</span>`;
        }

        playerOrder.forEach((pIndex, orderPosition) => {
            const player = gameState.players[pIndex];
            const bid = bidsForRound[player.name];
            const isAbandoned = (bid === 'A');
            const isStarter = (orderPosition === 0);

            const row = document.createElement('div');
            row.className = `round-player-row ${isAbandoned ? 'is-abandoned' : ''} ${isStarter ? 'is-parole' : ''}`;

            let contentHTML = '';
            if (isAbandoned) {
                contentHTML = `
                    <div class="player-row-profile">
                        <span class="parole-diamond" style="visibility: ${isStarter ? 'visible' : 'hidden'};">♦</span>
                        <div class="player-avatar-badge" style="background: ${player.color};">
                            ${player.name.charAt(0).toUpperCase()}
                        </div>
                        <div class="player-row-name-block">
                            <span class="player-row-name">${player.name}</span>
                            <span class="badge badge-neutral" style="margin-top: 4px;">A abandonné</span>
                        </div>
                    </div>
                    <div style="text-align: center; color: var(--text-muted); font-style: italic;">
                        0 pli (Cartes non jouées)
                    </div>
                    <div></div>
                `;
            } else {
                // Génération de boutons de sélection rapide pour toutes les manches (0 à currentCards)
                let quickChipsHTML = '<div class="quick-chips-row">';
                for (let c = 0; c <= currentCards; c++) {
                    const isActive = (c === 0);
                    quickChipsHTML += `<div class="quick-chip trick-quick-chip ${isActive ? 'active' : ''}" data-player-id="${pIndex}" data-value="${c}">${c}</div>`;
                }
                quickChipsHTML += '</div>';

                contentHTML = `
                    <div class="player-row-profile">
                        <span class="parole-diamond" style="visibility: ${isStarter ? 'visible' : 'hidden'};">♦</span>
                        <div class="player-avatar-badge" style="background: ${player.color};">
                            ${player.name.charAt(0).toUpperCase()}
                        </div>
                        <div class="player-row-name-block">
                            <span class="player-row-name">${player.name}</span>
                            <div style="display: flex; gap: 4px; flex-wrap: wrap;">
                                <span class="badge badge-primary" style="margin-top: 4px;">Annonce : ${bid} pli${bid > 1 ? 's' : ''}</span>
                                ${isStarter ? '<span class="badge badge-warning" style="margin-top: 4px;"><span class="parole-diamond" style="font-size: 0.85em; margin-right: 2px;">♦</span> Entame le 1er pli</span>' : ''}
                            </div>
                        </div>
                    </div>

                    <div style="display: flex; flex-direction: column; align-items: center;">
                        <div class="stepper-container">
                            <button type="button" class="stepper-btn stepper-btn-minus" data-target="trick-player-${pIndex}">−</button>
                            <input type="number" id="trick-player-${pIndex}" class="stepper-input trick-input" min="0" max="${currentCards}" value="0" data-player-id="${pIndex}">
                            <button type="button" class="stepper-btn stepper-btn-plus" data-target="trick-player-${pIndex}" data-max="${currentCards}">+</button>
                        </div>
                        ${quickChipsHTML}
                    </div>

                    <div class="player-row-actions">
                        <span id="trick-feedback-${pIndex}" class="badge badge-neutral">0 pli saisi</span>
                    </div>
                `;
            }

            row.innerHTML = contentHTML;
            tricksInputsDiv.appendChild(row);
        });

        // Stepper buttons in tricks phase
        tricksInputsDiv.querySelectorAll('.stepper-btn-minus').forEach(btn => {
            btn.addEventListener('click', () => {
                const input = document.getElementById(btn.dataset.target);
                if (input) {
                    const cur = parseInt(input.value, 10) || 0;
                    input.value = Math.max(0, cur - 1);
                    updateTotalTricksMade();
                }
            });
        });

        tricksInputsDiv.querySelectorAll('.stepper-btn-plus').forEach(btn => {
            btn.addEventListener('click', () => {
                const input = document.getElementById(btn.dataset.target);
                const max = parseInt(btn.dataset.max, 10);
                if (input) {
                    const cur = parseInt(input.value, 10) || 0;
                    input.value = Math.min(max, cur + 1);
                    updateTotalTricksMade();
                }
            });
        });

        // Quick chips
        tricksInputsDiv.querySelectorAll('.trick-quick-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                const pid = chip.dataset.playerId;
                const input = document.getElementById(`trick-player-${pid}`);
                if (input) {
                    input.value = chip.dataset.value;
                    updateTotalTricksMade();
                }
            });
        });

        tricksInputsDiv.querySelectorAll('.trick-input').forEach(input => {
            input.addEventListener('input', () => {
                let val = parseInt(input.value, 10);
                if (isNaN(val)) val = 0;
                if (val < 0) input.value = 0;
                if (val > currentCards) input.value = currentCards;
                updateTotalTricksMade();
            });
        });

        updateTotalTricksMade();

        biddingPhaseDiv.style.display = 'none';
        tricksPhaseDiv.style.display = 'block';
    }

    function updateTotalTricksMade() {
        let total = 0;
        const currentCards = gameState.roundCardSequence[gameState.currentRound];
        const bidsForRound = gameState.roundHistory[gameState.currentRound]?.bids || {};

        gameState.players.forEach((player, pIndex) => {
            const bid = bidsForRound[player.name];
            if (bid !== 'A') {
                const input = document.getElementById(`trick-player-${pIndex}`);
                const made = parseInt(input?.value, 10) || 0;
                total += made;

                const feedback = document.getElementById(`trick-feedback-${pIndex}`);
                if (feedback) {
                    if (made === bid) {
                        feedback.className = 'badge badge-success';
                        feedback.textContent = `Réussi (+${5 + 5 * made} pts)`;
                    } else {
                        const diff = Math.abs(bid - made);
                        feedback.className = 'badge badge-danger';
                        feedback.textContent = `Rompu (-${5 + 5 * diff} pts)`;
                    }
                }
            }
        });

        totalTricksMadeSpan.textContent = total;
        tricksStrategyBadge.classList.remove('valid', 'over', 'under');

        if (total === currentCards) {
            tricksStrategyBadge.classList.add('valid');
            tricksStrategyBadge.innerHTML = `<i class="fas fa-check-circle"></i> Total : <strong>${total}</strong> / ${currentCards} (Valide)`;
        } else if (total > currentCards) {
            tricksStrategyBadge.classList.add('over');
            tricksStrategyBadge.innerHTML = `<i class="fas fa-triangle-exclamation"></i> Total : <strong>${total}</strong> / ${currentCards} (Excédent de ${total - currentCards})`;
        } else {
            tricksStrategyBadge.classList.add('under');
            tricksStrategyBadge.innerHTML = `<i class="fas fa-triangle-exclamation"></i> Total : <strong>${total}</strong> / ${currentCards} (Manque ${currentCards - total})`;
        }

        // Mise à jour de la puce active (quick chip) pour chaque joueur en phase de levées
        tricksInputsDiv.querySelectorAll('.round-player-row').forEach(row => {
            const input = row.querySelector('.trick-input');
            if (input) {
                const val = input.value;
                row.querySelectorAll('.quick-chip').forEach(chip => {
                    chip.classList.toggle('active', chip.dataset.value === val);
                });
            }
        });
    }

    // Validation des Levées et Calcul des Scores
    submitTricksBtn.addEventListener('click', () => {
        errorTricks.textContent = '';
        const currentCards = gameState.roundCardSequence[gameState.currentRound];
        let totalTricks = 0;
        const currentTricks = {};
        let allValid = true;

        const bidsForRound = gameState.roundHistory[gameState.currentRound].bids;

        gameState.players.forEach((player, pIndex) => {
            const bid = bidsForRound[player.name];
            if (bid === 'A') {
                currentTricks[player.name] = 0;
            } else {
                const input = document.getElementById(`trick-player-${pIndex}`);
                const val = parseInt(input.value, 10);
                if (isNaN(val) || val < 0 || val > currentCards) {
                    allValid = false;
                }
                totalTricks += val;
                currentTricks[player.name] = val;
            }
        });

        if (!allValid) {
            errorTricks.textContent = `Chaque nombre de levées doit être entre 0 et ${currentCards}.`;
            return;
        }

        if (totalTricks !== currentCards) {
            errorTricks.textContent = `Le total des levées saisies (${totalTricks}) doit être exactement égal au nombre de cartes (${currentCards}).`;
            showToast(`Total levées incorrect : ${totalTricks} au lieu de ${currentCards}`, "warning");
            return;
        }

        // Enregistrement des levées
        gameState.roundHistory[gameState.currentRound].tricks = currentTricks;
        calculateRoundScores();
        updateLiveScoreboard();

        // Passage à la manche suivante
        gameState.currentRound++;

        // Rotation du donneur pour la manche suivante
        const dealerStep = (gameState.distributionDirection === 'clockwise') ? 1 : -1;
        gameState.currentDealerIndex = ((gameState.currentDealerIndex + dealerStep) % gameState.numPlayers + gameState.numPlayers) % gameState.numPlayers;

        if (gameState.currentRound >= gameState.totalRounds) {
            endGame();
        } else {
            saveGameState();
            startGameUI();
            showToast(`Manche ${gameState.currentRound} terminée et validée !`, "success");
        }
    });

    function calculateRoundScores() {
        const roundData = gameState.roundHistory[gameState.currentRound];
        roundData.scoresChange = {};
        roundData.scoresAfter = {};

        gameState.players.forEach(player => {
            const bid = roundData.bids[player.name];
            let scoreDelta = 0;

            if (bid === 'A') {
                player.bidsHistory.push(null);
                player.tricksHistory.push(null);
            } else {
                const tricksWon = roundData.tricks[player.name];
                player.bidsHistory.push(bid);
                player.tricksHistory.push(tricksWon);

                if (bid === tricksWon) {
                    scoreDelta = 5 + (5 * tricksWon);
                    player.contractsMade++;
                } else {
                    const diff = Math.abs(bid - tricksWon);
                    scoreDelta = -(5 + (5 * diff));
                    player.contractsBroken++;
                }
            }

            player.score += scoreDelta;
            player.scoresChangeHistory.push(scoreDelta);
            player.scoresAfterHistory.push(player.score);

            roundData.scoresChange[player.name] = scoreDelta;
            roundData.scoresAfter[player.name] = player.score;
        });
    }

    // --- Correction de la manche précédente (Undo) ---
    undoRoundBtn.addEventListener('click', handleUndoRound);

    async function handleUndoRound() {
        if (gameState.currentRound === 0) return;

        const ok = await showConfirmDialog(
            "Corriger la dernière manche",
            `Voulez-vous vraiment annuler et corriger la manche ${gameState.currentRound} ? Tous les scores et états d'abandons associés seront restaurés.`,
            "Annuler la manche",
            "btn-warning"
        );
        if (!ok) return;

        gameState.currentRound--;
        const lastRoundData = gameState.roundHistory.pop();
        const reversalInfo = lastRoundData.reversalInfo;
        const isAscent = gameState.currentRound <= gameState.peakRound;

        // Restaurer le donneur exact enregistré lors de cette manche
        gameState.currentDealerIndex = lastRoundData.dealerIndex;

        // Annuler l'inversion si elle avait été jouée lors de cette manche
        if (reversalInfo) {
            gameState.distributionDirection = (gameState.distributionDirection === 'clockwise') ? 'counter-clockwise' : 'clockwise';
        }

        // Restauration des scores, compteurs et historiques des joueurs
        gameState.players.forEach((player, pIndex) => {
            const delta = lastRoundData.scoresChange[player.name] || 0;
            player.score -= delta;

            player.bidsHistory.pop();
            player.tricksHistory.pop();
            player.scoresChangeHistory.pop();
            player.scoresAfterHistory.pop();

            const bid = lastRoundData.bids[player.name];

            // Restauration des coûts d'inversion
            if (reversalInfo && reversalInfo.playerId === pIndex) {
                player.reversalsUsed--;
                player.totalAbandons -= reversalInfo.cost;
                if (isAscent) player.abandonsUsedAscent -= reversalInfo.cost;
                else player.abandonsUsedDescent -= reversalInfo.cost;
            }

            // Restauration des abandons
            if (bid === 'A') {
                if (!reversalInfo || reversalInfo.playerId !== pIndex || reversalInfo.cost !== 3) {
                    player.totalAbandons--;
                    if (isAscent) player.abandonsUsedAscent--;
                    else player.abandonsUsedDescent--;
                }
            } else if (bid !== undefined) {
                const tricksWon = lastRoundData.tricks[player.name];
                if (bid === tricksWon) player.contractsMade--;
                else player.contractsBroken--;
            }
        });

        saveGameState();
        startGameUI();
        showToast(`Manche ${gameState.currentRound + 1} réouverte pour correction.`, "info");
    }

    // --- Annuler la partie en cours ---
    cancelGameBtn.addEventListener('click', async () => {
        const ok = await showConfirmDialog(
            "Abandonner la partie",
            "Voulez-vous vraiment annuler la partie en cours ? Toute la progression sera perdue."
        );
        if (ok) {
            clearGameState();
            showScreen('setup-screen');
            generatePlayerNameInputs();
            checkExistingGameBanner();
            showToast("Partie annulée.", "info");
        }
    });

    // --- Tableau des Scores en direct (Leaderboard) ---
    function updateLiveScoreboard() {
        scoresTbody.innerHTML = '';
        const sorted = [...gameState.players].sort((a, b) => {
            if (b.score !== a.score) return b.score - a.score;
            return a.contractsBroken - b.contractsBroken; // Départage par moins de contrats rompus
        });

        const isAscent = gameState.currentRound <= gameState.peakRound;
        const maxAbandons = gameState.gameOptions.abandons;

        sorted.forEach((player, rankIndex) => {
            const tr = scoresTbody.insertRow();
            const lastDelta = player.scoresChangeHistory[player.scoresChangeHistory.length - 1];

            let rankHTML = '';
            if (rankIndex === 0) rankHTML = `<span class="rank-badge rank-1">🥇</span>`;
            else if (rankIndex === 1) rankHTML = `<span class="rank-badge rank-2">🥈</span>`;
            else if (rankIndex === 2) rankHTML = `<span class="rank-badge rank-3">🥉</span>`;
            else rankHTML = `<span class="rank-badge">${rankIndex + 1}</span>`;

            let deltaHTML = '';
            if (lastDelta !== undefined) {
                if (lastDelta > 0) deltaHTML = `<span class="delta-badge delta-positive">+${lastDelta}</span>`;
                else if (lastDelta < 0) deltaHTML = `<span class="delta-badge delta-negative">${lastDelta}</span>`;
                else deltaHTML = `<span class="delta-badge delta-neutral">0</span>`;
            }

            const currentPhaseAbandonsUsed = isAscent ? player.abandonsUsedAscent : player.abandonsUsedDescent;
            const abandonsLeft = maxAbandons > 0 ? (maxAbandons - currentPhaseAbandonsUsed) : 0;

            tr.innerHTML = `
                <td>${rankHTML}</td>
                <td>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: ${player.color};"></span>
                        <strong>${player.name}</strong>
                    </div>
                </td>
                <td><strong>${player.score}</strong> ${deltaHTML}</td>
                <td><span style="color: var(--success); font-weight: 700;">${player.contractsMade}</span> / <span style="color: var(--danger); font-weight: 700;">${player.contractsBroken}</span></td>
                <td>${maxAbandons > 0 ? `${abandonsLeft} restants` : '-'}</td>
            `;
        });
    }

    // --- Feuille de Marque Complète (Modal) ---
    function renderFullScoreSheet() {
        fullScoresheetThead.innerHTML = '';
        fullScoresheetTbody.innerHTML = '';

        if (!gameState.roundHistory || gameState.roundHistory.length === 0) {
            fullScoresheetTbody.innerHTML = `<tr><td colspan="10" style="text-align: center; padding: 24px; color: var(--text-muted);">Aucune manche terminée pour le moment.</td></tr>`;
            return;
        }

        // Header
        let headerHTML = `
            <tr>
                <th>Manche</th>
                <th>Cartes</th>
                <th>Donneur</th>
        `;
        gameState.players.forEach(p => {
            headerHTML += `<th colspan="3" style="border-left: 2px solid var(--border-subtle);">${p.name}</th>`;
        });
        headerHTML += `</tr><tr><th></th><th></th><th></th>`;
        gameState.players.forEach(() => {
            headerHTML += `<th style="font-size: 0.75rem; border-left: 2px solid var(--border-subtle);">Ann.</th><th style="font-size: 0.75rem;">Lev.</th><th style="font-size: 0.75rem;">Score</th>`;
        });
        headerHTML += `</tr>`;
        fullScoresheetThead.innerHTML = headerHTML;

        // Rows
        gameState.roundHistory.forEach(r => {
            const tr = document.createElement('tr');
            let rowHTML = `
                <td><strong>M${r.roundNum}</strong></td>
                <td>${r.cards}</td>
                <td>${r.dealerName}</td>
            `;

            gameState.players.forEach(p => {
                const bid = r.bids ? r.bids[p.name] : '-';
                const trick = r.tricks ? r.tricks[p.name] : '-';
                const delta = r.scoresChange ? r.scoresChange[p.name] : 0;
                const scoreAfter = r.scoresAfter ? r.scoresAfter[p.name] : '-';

                let deltaColor = 'inherit';
                if (delta > 0) deltaColor = 'var(--success)';
                else if (delta < 0) deltaColor = 'var(--danger)';

                rowHTML += `
                    <td style="border-left: 2px solid var(--border-subtle);">${bid === 'A' ? '<span class="badge badge-neutral" style="padding: 2px 6px;">A</span>' : bid}</td>
                    <td>${bid === 'A' ? '-' : trick}</td>
                    <td style="font-weight: 700; color: ${deltaColor};">${scoreAfter}</td>
                `;
            });
            tr.innerHTML = rowHTML;
            fullScoresheetTbody.appendChild(tr);
        });
    }

    openScoresheetBtn.addEventListener('click', () => {
        renderFullScoreSheet();
        scoresheetModal.classList.add('active');
    });

    endgameScoresheetBtn.addEventListener('click', () => {
        renderFullScoreSheet();
        scoresheetModal.classList.add('active');
    });

    quickRulesBtn.addEventListener('click', () => rulesModal.classList.add('active'));

    document.querySelectorAll('.close-modal-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.dataset.modal;
            if (targetId) document.getElementById(targetId)?.classList.remove('active');
        });
    });

    document.querySelectorAll('.modal-overlay').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.classList.remove('active');
        });
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
        }
    });

    // --- Fin de Partie & Podium ---
    function endGame() {
        // Calcul du Bonus de Perfection (si activé et 5 abandons)
        if (gameState.gameOptions.bonus && gameState.gameOptions.abandons === 5) {
            gameState.players.forEach(player => {
                if (player.totalAbandons === 10) {
                    if (player.contractsBroken === 0) player.bonusPoints = 60;
                    else if (player.contractsBroken === 1) player.bonusPoints = 30;
                    else if (player.contractsBroken === 2) player.bonusPoints = 15;
                    player.score += player.bonusPoints;
                }
            });
        }

        showScreen('end-game-screen');

        // Tri des joueurs selon les règles officielles (Score > moins de rompus > plus de réussis)
        const sortedPlayers = [...gameState.players].sort((a, b) => {
            if (b.score !== a.score) return b.score - a.score;
            if (a.contractsBroken !== b.contractsBroken) return a.contractsBroken - b.contractsBroken;
            return b.contractsMade - a.contractsMade;
        });

        const winner = sortedPlayers[0];
        winnerNameSpan.textContent = `${winner.name} (${winner.score} pts)`;

        // Rendu du Podium (Top 3)
        podiumSection.innerHTML = '';
        const podiumOrder = [];
        if (sortedPlayers.length >= 2) podiumOrder.push({ p: sortedPlayers[1], rank: 2 });
        if (sortedPlayers.length >= 1) podiumOrder.push({ p: sortedPlayers[0], rank: 1 });
        if (sortedPlayers.length >= 3) podiumOrder.push({ p: sortedPlayers[2], rank: 3 });

        podiumOrder.forEach(item => {
            const col = document.createElement('div');
            col.className = `podium-column podium-${item.rank}`;
            col.innerHTML = `
                <div class="podium-avatar-card">
                    ${item.rank === 1 ? '<i class="fas fa-crown podium-crown"></i>' : ''}
                    <div class="player-avatar-badge" style="background: ${item.p.color}; margin: 0 auto;">
                        ${item.p.name.charAt(0).toUpperCase()}
                    </div>
                    <div class="podium-name">${item.p.name}</div>
                    <div class="podium-score">${item.p.score} pts</div>
                </div>
                <div class="podium-pedestal">${item.rank}</div>
            `;
            podiumSection.appendChild(col);
        });

        // Badges d'honneur
        renderHonors(sortedPlayers);

        // Tableau récapitulatif
        finalScoresTbody.innerHTML = '';
        sortedPlayers.forEach((player, index) => {
            const tr = finalScoresTbody.insertRow();
            tr.innerHTML = `
                <td><strong>#${index + 1}</strong></td>
                <td>
                    <div style="display: flex; align-items: center; gap: 8px;">
                        <span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: ${player.color};"></span>
                        <strong>${player.name}</strong>
                    </div>
                </td>
                <td style="font-weight: 800; color: var(--primary); font-size: 1.05rem;">${player.score}</td>
                <td style="color: var(--success); font-weight: 700;">${player.contractsMade}</td>
                <td style="color: var(--danger); font-weight: 700;">${player.contractsBroken}</td>
                <td>${player.totalAbandons}</td>
                <td>${player.reversalsUsed}</td>
                <td>${player.bonusPoints > 0 ? `<span class="badge badge-warning">+${player.bonusPoints}</span>` : '0'}</td>
            `;
        });

        generateCharts();
        clearGameState(); // La partie est terminée

        // Confettis de célébration
        if (typeof confetti === 'function') {
            confetti({
                particleCount: 120,
                spread: 70,
                origin: { y: 0.6 }
            });
            setTimeout(() => {
                confetti({
                    particleCount: 80,
                    angle: 60,
                    spread: 55,
                    origin: { x: 0 }
                });
                confetti({
                    particleCount: 80,
                    angle: 120,
                    spread: 55,
                    origin: { x: 1 }
                });
            }, 300);
        }
    }

    function renderHonors(sorted) {
        honorsContainer.innerHTML = '';

        // Tireur d'élite (meilleur taux de contrats réussis)
        const bestAccuracy = [...sorted].sort((a, b) => {
            const rateA = a.contractsMade / Math.max(1, a.contractsMade + a.contractsBroken);
            const rateB = b.contractsMade / Math.max(1, b.contractsMade + b.contractsBroken);
            return rateB - rateA;
        })[0];

        // Stratège de l'inversion
        const mostReversals = [...sorted].sort((a, b) => b.reversalsUsed - a.reversalsUsed)[0];

        // Maître des abandons
        const mostAbandons = [...sorted].sort((a, b) => b.totalAbandons - a.totalAbandons)[0];

        const cards = [
            {
                icon: 'crosshairs',
                title: 'Tireur d\'Élite',
                player: bestAccuracy.name,
                desc: `${bestAccuracy.contractsMade} contrats réussis`
            }
        ];

        if (mostReversals.reversalsUsed > 0) {
            cards.push({
                icon: 'rotate',
                title: 'Maître de l\'Inversion',
                player: mostReversals.name,
                desc: `${mostReversals.reversalsUsed} inversion${mostReversals.reversalsUsed > 1 ? 's' : ''}`
            });
        }

        if (mostAbandons.totalAbandons > 0) {
            cards.push({
                icon: 'shield-alt',
                title: 'Esquive Parfaite',
                player: mostAbandons.name,
                desc: `${mostAbandons.totalAbandons} abandons utilisés`
            });
        }

        sorted.forEach(p => {
            if (p.bonusPoints > 0) {
                cards.push({
                    icon: 'gem',
                    title: 'Bonus de Perfection',
                    player: p.name,
                    desc: `+${p.bonusPoints} points remportés`
                });
            }
        });

        cards.forEach(c => {
            const el = document.createElement('div');
            el.className = 'honor-card';
            el.innerHTML = `
                <div class="honor-icon"><i class="fas fa-${c.icon}"></i></div>
                <div>
                    <div class="honor-title">${c.title}</div>
                    <div class="honor-player">${c.player}</div>
                    <div style="font-size: 0.775rem; color: var(--text-muted);">${c.desc}</div>
                </div>
            `;
            honorsContainer.appendChild(el);
        });
    }

    // --- Graphiques Chart.js Modernes & Adaptatifs ---
    function generateCharts() {
        if (scoreEvolutionChartInstance) scoreEvolutionChartInstance.destroy();
        if (contractsChartInstance) contractsChartInstance.destroy();

        const isDark = document.body.classList.contains('dark-mode');
        const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';
        const textColor = isDark ? '#94a3b8' : '#64748b';

        // 1. Évolution des scores
        const roundLabels = Array.from({ length: gameState.totalRounds }, (_, i) => `M${i + 1}`);

        const datasetsScore = gameState.players.map(player => {
            const dataPoints = [];
            let running = 0;
            gameState.roundHistory.forEach(r => {
                running += (r.scoresChange ? (r.scoresChange[player.name] || 0) : 0);
                dataPoints.push(running);
            });
            if (player.bonusPoints > 0 && dataPoints.length > 0) {
                dataPoints[dataPoints.length - 1] += player.bonusPoints;
            }

            return {
                label: player.name,
                data: dataPoints,
                borderColor: player.color,
                backgroundColor: player.color + '22',
                borderWidth: 3,
                tension: 0.25,
                fill: false,
                pointRadius: 3,
                pointHoverRadius: 6
            };
        });

        const scoreCanvas = document.getElementById('score-evolution-chart');
        if (scoreCanvas && window.Chart) {
            scoreEvolutionChartInstance = new Chart(scoreCanvas, {
                type: 'line',
                data: { labels: roundLabels, datasets: datasetsScore },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: { mode: 'index', intersect: false },
                    plugins: {
                        legend: { labels: { color: textColor, font: { family: 'Outfit', weight: '600' } } },
                        tooltip: { padding: 10, cornerRadius: 8 }
                    },
                    scales: {
                        x: { grid: { color: gridColor }, ticks: { color: textColor, font: { family: 'Outfit' } } },
                        y: { grid: { color: gridColor }, ticks: { color: textColor, font: { family: 'Outfit' } } }
                    }
                }
            });
        }

        // 2. Performance des contrats (Bar chart)
        const contractsData = {
            labels: gameState.players.map(p => p.name),
            datasets: [
                {
                    label: 'Contrats Réussis',
                    data: gameState.players.map(p => p.contractsMade),
                    backgroundColor: '#10b981',
                    borderRadius: 6
                },
                {
                    label: 'Contrats Rompus',
                    data: gameState.players.map(p => p.contractsBroken),
                    backgroundColor: '#ef4444',
                    borderRadius: 6
                }
            ]
        };

        const contractsCanvas = document.getElementById('contracts-chart');
        if (contractsCanvas && window.Chart) {
            contractsChartInstance = new Chart(contractsCanvas, {
                type: 'bar',
                data: contractsData,
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { labels: { color: textColor, font: { family: 'Outfit', weight: '600' } } }
                    },
                    scales: {
                        x: { grid: { display: false }, ticks: { color: textColor, font: { family: 'Outfit' } } },
                        y: { beginAtZero: true, grid: { color: gridColor }, ticks: { color: textColor, font: { family: 'Outfit' }, precision: 0 } }
                    }
                }
            });
        }
    }

    // --- Export PDF Professionnel et Net ---
    exportPdfBtn.addEventListener('click', () => {
        showToast("Génération du rapport PDF en cours...", "info");

        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('p', 'pt', 'a4');
        const margin = 36;
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        let currentY = margin;

        // ==========================================
        // PAGE 1 : PALMARÈS DU TOURNOI & GRAPHIQUES
        // ==========================================

        // 1. Bannière En-tête de Luxe (Indigo & Obsidian)
        pdf.setFillColor(15, 23, 42); // Slate 900
        pdf.rect(0, 0, pageWidth, 68, 'F');
        pdf.setFillColor(99, 102, 241); // Indigo accent bar
        pdf.rect(0, 64, pageWidth, 4, 'F');

        // Logo SVG incorporé dans le PDF
        const logoImgEl = document.querySelector('.brand-logo-img');
        let logoDataUrl = null;
        if (logoImgEl && logoImgEl.complete) {
            try {
                const offCanvas = document.createElement('canvas');
                offCanvas.width = 128;
                offCanvas.height = 128;
                const offCtx = offCanvas.getContext('2d');
                offCtx.drawImage(logoImgEl, 0, 0, 128, 128);
                logoDataUrl = offCanvas.toDataURL('image/png');
                pdf.addImage(logoDataUrl, 'PNG', margin, 14, 40, 40);
            } catch (e) {}
        }

        const titleOffsetX = logoDataUrl ? 20 : 0;
        pdf.setTextColor(255, 255, 255);
        pdf.setFontSize(17);
        pdf.setFont('helvetica', 'bold');
        pdf.text("UPDOWN (ESCALIER) — RAPPORT OFFICIEL", (pageWidth + titleOffsetX) / 2, 34, { align: 'center' });

        pdf.setFontSize(9);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(148, 163, 184); // Slate 400
        pdf.text("Feuille d'arbitrage officiel et analyse de performance de match", (pageWidth + titleOffsetX) / 2, 50, { align: 'center' });

        currentY = 82;

        // Métadonnées du match
        pdf.setTextColor(71, 85, 105);
        pdf.setFontSize(8.5);
        pdf.setFont('helvetica', 'bold');
        pdf.text(`Date : ${new Date().toLocaleDateString('fr-FR')} à ${new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`, margin, currentY);
        pdf.text(`Table : ${gameState.numPlayers} Joueurs  |  ${gameState.totalRounds} Manches  |  Abandons : ${gameState.gameOptions.abandons}/phase  |  Bonus : ${gameState.gameOptions.bonus ? 'Activé' : 'Désactivé'}`, pageWidth - margin, currentY, { align: 'right' });
        currentY += 14;

        // 2. Encadré Vainqueur Spotlight (Golden Champion Card)
        const sorted = [...gameState.players].sort((a, b) => {
            if (b.score !== a.score) return b.score - a.score;
            if (a.contractsBroken !== b.contractsBroken) return a.contractsBroken - b.contractsBroken;
            return b.contractsMade - a.contractsMade;
        });
        const winner = sorted[0];

        pdf.setFillColor(254, 243, 199); // Amber light
        pdf.setDrawColor(245, 158, 11); // Amber 500
        pdf.setLineWidth(1.5);
        pdf.roundedRect(margin, currentY, pageWidth - margin * 2, 42, 6, 6, 'FD');

        pdf.setTextColor(180, 83, 9); // Amber 700
        pdf.setFontSize(11);
        pdf.setFont('helvetica', 'bold');
        pdf.text(`CHAMPION DE LA PARTIE : ${winner.name.toUpperCase()} (1ère place)`, margin + 14, currentY + 18);

        pdf.setFontSize(8.5);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(120, 53, 15);
        const winAccuracy = Math.round((winner.contractsMade / Math.max(1, winner.contractsMade + winner.contractsBroken)) * 100);
        pdf.text(`Score Final : ${winner.score} pts   |   Contrats : ${winner.contractsMade} réussis / ${winner.contractsBroken} rompus (${winAccuracy}%)   |   Abandons : ${winner.totalAbandons}   |   Bonus : +${winner.bonusPoints} pts`, margin + 14, currentY + 32);

        currentY += 54;

        // 3. Tableau Officiel des Scores Finaux
        const finalHeaders = [['Rang', 'Joueur', 'Score Final', 'Contrats Réussis', 'Contrats Rompus', 'Précision', 'Abandons', 'Inversions', 'Bonus']];
        const finalBody = sorted.map((p, idx) => {
            let rankLabel = `#${idx + 1}`;
            if (idx === 0) rankLabel = '#1 (Or)';
            else if (idx === 1) rankLabel = '#2 (Argent)';
            else if (idx === 2) rankLabel = '#3 (Bronze)';

            const acc = Math.round((p.contractsMade / Math.max(1, p.contractsMade + p.contractsBroken)) * 100);

            return [
                rankLabel,
                p.name,
                `${p.score} pts`,
                p.contractsMade,
                p.contractsBroken,
                `${acc}%`,
                p.totalAbandons,
                p.reversalsUsed,
                p.bonusPoints > 0 ? `+${p.bonusPoints}` : '-'
            ];
        });

        pdf.autoTable({
            startY: currentY,
            head: finalHeaders,
            body: finalBody,
            theme: 'grid',
            headStyles: {
                fillColor: [79, 70, 229], // Indigo 600
                textColor: [255, 255, 255],
                fontSize: 8.5,
                fontStyle: 'bold',
                halign: 'center',
                cellPadding: 5
            },
            bodyStyles: {
                fontSize: 8,
                textColor: [30, 41, 59],
                halign: 'center',
                cellPadding: 4.5
            },
            columnStyles: {
                0: { halign: 'center', fontStyle: 'bold', cellWidth: 55 },
                1: { halign: 'left', fontStyle: 'bold', cellWidth: 85 },
                2: { fontStyle: 'bold', textColor: [79, 70, 229] },
                3: { textColor: [16, 185, 129], fontStyle: 'bold' },
                4: { textColor: [239, 68, 68], fontStyle: 'bold' }
            },
            alternateRowStyles: { fillColor: [248, 250, 252] }
        });

        currentY = pdf.previousAutoTable.finalY + 16;

        // 4. Graphiques d'Analyse Côte-à-Côte (250pt x 175pt chacun)
        const chartWidth = (pageWidth - margin * 2 - 14) / 2; // 254pt
        const chartHeight = 165;

        function renderOffscreenCanvas(canvasEl) {
            if (!canvasEl) return null;
            const off = document.createElement('canvas');
            off.width = canvasEl.width || 600;
            off.height = canvasEl.height || 400;
            const ctx = off.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, off.width, off.height);
            ctx.drawImage(canvasEl, 0, 0);
            return off.toDataURL('image/png', 1.0);
        }

        const scoreCanvas = document.getElementById('score-evolution-chart');
        const scoreImg = renderOffscreenCanvas(scoreCanvas);

        const contractsCanvas = document.getElementById('contracts-chart');
        const contractsImg = renderOffscreenCanvas(contractsCanvas);

        // Titres des graphiques
        pdf.setFontSize(9.5);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(79, 70, 229);
        pdf.text("Évolution des Scores au fil des Manches", margin, currentY);
        pdf.text("Bilan des Contrats (Réussis vs Rompus)", margin + chartWidth + 14, currentY);
        currentY += 8;

        // Cadres graphiques
        pdf.setDrawColor(226, 232, 240);
        pdf.setLineWidth(1);

        if (scoreImg) {
            pdf.roundedRect(margin, currentY, chartWidth, chartHeight, 4, 4, 'S');
            pdf.addImage(scoreImg, 'PNG', margin + 2, currentY + 2, chartWidth - 4, chartHeight - 4);
        }

        if (contractsImg) {
            const rightX = margin + chartWidth + 14;
            pdf.roundedRect(rightX, currentY, chartWidth, chartHeight, 4, 4, 'S');
            pdf.addImage(contractsImg, 'PNG', rightX + 2, currentY + 2, chartWidth - 4, chartHeight - 4);
        }

        // Bas de page 1
        pdf.setDrawColor(226, 232, 240);
        pdf.line(margin, pageHeight - 24, pageWidth - margin, pageHeight - 24);
        pdf.setFontSize(7.5);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(148, 163, 184);
        pdf.text("UpDown Escalier Counter — Rapport de Tournoi Officiel", margin, pageHeight - 14);
        pdf.text("Page 1 / 2", pageWidth - margin, pageHeight - 14, { align: 'right' });

        // ==========================================
        // PAGE 2 : FEUILLE DE MARQUE EN MATRICE
        // ==========================================
        pdf.addPage();
        currentY = margin;

        // En-tête Page 2
        pdf.setFillColor(15, 23, 42);
        pdf.rect(0, 0, pageWidth, 38, 'F');
        pdf.setFillColor(99, 102, 241);
        pdf.rect(0, 36, pageWidth, 2.5, 'F');

        if (logoDataUrl) {
            pdf.addImage(logoDataUrl, 'PNG', pageMargin, 7, 24, 24);
        }

        const page2TitleOffset = logoDataUrl ? 12 : 0;
        pdf.setTextColor(255, 255, 255);
        pdf.setFontSize(12);
        pdf.setFont('helvetica', 'bold');
        pdf.text("FEUILLE DE MARQUE OFFICIELLE (MANCHE PAR MANCHE)", (pageWidth + page2TitleOffset) / 2, 23, { align: 'center' });

        currentY = 48;

        const pageMargin = 16;
        pdf.setFontSize(7.5);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(71, 85, 105);
        pdf.text("Légende : Vert = Contrat Réussi (+pts)  |  Rouge = Contrat Rompu (-pts)  |  Gris = Abandon (0 pt)  |  (Tot:) = Score cumulé  |  * = Inversion", pageMargin, currentY);
        currentY += 8;

        let hasAnyReversalInGame = false;

        // Construction des colonnes de la matrice : Manche | Cartes | Donneur | [Joueur 1] | [Joueur 2] ...
        const matrixHeaders = [
            ['Manche', 'Cartes', 'Donneur', ...gameState.players.map(p => `${p.name}\n(${p.score} pts)`)]
        ];

        const matrixBody = gameState.roundHistory.map(r => {
            const isReversal = !!r.reversalInfo;
            if (isReversal) hasAnyReversalInGame = true;
            const roundLabel = isReversal ? `M${r.roundNum} *` : `M${r.roundNum}`;
            const cardsLabel = `${r.cards} c.`;
            const dealerLabel = r.dealerName;

            const playerCells = gameState.players.map(p => {
                const bid = r.bids ? r.bids[p.name] : '-';
                const trick = r.tricks ? r.tricks[p.name] : '-';
                const delta = r.scoresChange ? r.scoresChange[p.name] : 0;
                const total = r.scoresAfter ? r.scoresAfter[p.name] : '-';

                const isPlayerReversal = r.reversalInfo && r.reversalInfo.playerId === p.id;
                const revNote = isPlayerReversal ? `\n* Inv. (-${r.reversalInfo.cost} ab.)` : '';

                if (bid === 'A') {
                    return `ABANDON\n0 pt  (Tot: ${total})${revNote}`;
                }
                const sign = delta > 0 ? `+${delta}` : `${delta}`;
                return `Ann: ${bid} | Fait: ${trick}\n${sign} pts  (Tot: ${total})${revNote}`;
            });

            return [roundLabel, cardsLabel, dealerLabel, ...playerCells];
        });

        // Largeurs de colonnes optimisées pour occuper toute la largeur sans coupure de texte
        const totalContentWidth = pageWidth - pageMargin * 2; // 595.28 - 32 = 563.28 pt
        const fixedColsWidth = 26 + 26 + 48; // 100 pt
        const totalPlayerCols = gameState.players.length;
        const perPlayerWidth = Math.floor((totalContentWidth - fixedColsWidth) / totalPlayerCols);

        const colStyles = {
            0: { cellWidth: 26, halign: 'center', fontStyle: 'bold' },
            1: { cellWidth: 26, halign: 'center', fontStyle: 'bold' },
            2: { cellWidth: 48, halign: 'center', fontStyle: 'bold' }
        };

        const fontSizeForPlayers = totalPlayerCols >= 6 ? 6.5 : (totalPlayerCols === 5 ? 7.2 : 7.8);

        gameState.players.forEach((p, idx) => {
            colStyles[3 + idx] = {
                cellWidth: perPlayerWidth,
                halign: 'center',
                fontSize: fontSizeForPlayers,
                cellPadding: 2.8
            };
        });

        pdf.autoTable({
            startY: currentY,
            head: matrixHeaders,
            body: matrixBody,
            margin: { left: pageMargin, right: pageMargin },
            theme: 'grid',
            headStyles: {
                fillColor: [30, 41, 59], // Slate 800
                textColor: [255, 255, 255],
                fontSize: 7.5,
                fontStyle: 'bold',
                halign: 'center',
                valign: 'middle',
                cellPadding: 4
            },
            bodyStyles: {
                fontSize: fontSizeForPlayers,
                textColor: [30, 41, 59],
                valign: 'middle',
                cellPadding: 2.6,
                lineColor: [203, 213, 225],
                lineWidth: 0.5
            },
            columnStyles: colStyles,
            didParseCell: function(data) {
                if (data.section === 'body') {
                    if (data.column.index === 0) {
                        data.cell.styles.fillColor = [248, 250, 252];
                        data.cell.styles.textColor = [79, 70, 229]; // Indigo
                    } else if (data.column.index === 1) {
                        data.cell.styles.fillColor = [248, 250, 252];
                        data.cell.styles.textColor = [30, 41, 59];
                    } else if (data.column.index === 2) {
                        data.cell.styles.fillColor = [248, 250, 252];
                        data.cell.styles.textColor = [15, 23, 42];
                    } else if (data.column.index >= 3) {
                        const playerIndex = data.column.index - 3;
                        const player = gameState.players[playerIndex];
                        const round = gameState.roundHistory[data.row.index];
                        if (round && player) {
                            const bid = round.bids ? round.bids[player.name] : null;
                            const trick = round.tricks ? round.tricks[player.name] : null;

                            if (bid === 'A') {
                                data.cell.styles.fillColor = [241, 245, 249]; // Soft slate
                                data.cell.styles.textColor = [71, 85, 105];   // Slate 600
                            } else if (bid !== null && trick !== null && bid === trick) {
                                data.cell.styles.fillColor = [236, 253, 245]; // Soft emerald
                                data.cell.styles.textColor = [6, 95, 70];     // Dark emerald 800
                                data.cell.styles.fontStyle = 'bold';
                            } else if (bid !== null && trick !== null) {
                                data.cell.styles.fillColor = [254, 242, 242]; // Soft coral red
                                data.cell.styles.textColor = [153, 27, 27];   // Dark red 800
                                data.cell.styles.fontStyle = 'bold';
                            }
                        }
                    }
                }
            }
        });

        // Note de bas de tableau si inversion
        const tableBottomY = pdf.previousAutoTable.finalY + 8;
        if (hasAnyReversalInGame && tableBottomY < pageHeight - 28) {
            pdf.setFontSize(7);
            pdf.setFont('helvetica', 'italic');
            pdf.setTextColor(100, 116, 139);
            pdf.text("* Inversion de sens : Ordre de distribution et de jeu inversé par le joueur indiqué (payé en abandons).", pageMargin, tableBottomY);
        }

        // Bas de page 2
        pdf.setDrawColor(226, 232, 240);
        pdf.line(margin, pageHeight - 24, pageWidth - margin, pageHeight - 24);
        pdf.setFontSize(7.5);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(148, 163, 184);
        pdf.text("UpDown Escalier Counter — Rapport de Tournoi Officiel", margin, pageHeight - 14);
        pdf.text("Page 2 / 2", pageWidth - margin, pageHeight - 14, { align: 'right' });

        const filename = `UpDown_Escalier_Partie_${new Date().toISOString().slice(0, 10)}.pdf`;
        pdf.save(filename);
        showToast("Rapport PDF officiel 2 pages généré avec succès !", "success");
    });

    // Nouvelle partie depuis l'écran de fin
    newGameBtn.addEventListener('click', () => {
        clearGameState();
        showScreen('setup-screen');
        generatePlayerNameInputs();
        checkExistingGameBanner();
    });

    brandHomeBtn.addEventListener('click', () => {
        if (gameState.currentRound === 0) {
            showScreen('setup-screen');
        }
    });

    // --- Dev / Simulation Tools ---
    devToolsToggleBtn.addEventListener('click', () => {
        devToolbar.classList.toggle('active');
    });

    closeDevToolsBtn.addEventListener('click', () => {
        devToolbar.classList.remove('active');
    });

    // 1. Partie Rapide (5 Joueurs avec 5 abandons)
    createTestGameBtn.addEventListener('click', () => {
        numPlayersSelect.value = '5';
        numPlayersSegmented.querySelectorAll('.segmented-option').forEach(o => {
            o.classList.toggle('active', o.dataset.value === '5');
        });

        generatePlayerNameInputs();

        const testNames = ["Noah", "Spart", "Alex", "Nao", "Jean"];
        playerNamesInputsDiv.querySelectorAll('input').forEach((inp, i) => {
            inp.value = testNames[i] || `Joueur ${i + 1}`;
            const avatar = inp.closest('.player-input-card')?.querySelector('.player-avatar-badge');
            if (avatar) avatar.textContent = inp.value.charAt(0).toUpperCase();
        });

        const optQuintuple = document.getElementById('option-abandon-quintuple');
        if (optQuintuple) {
            optQuintuple.checked = true;
            document.querySelectorAll('.option-radio-card').forEach(c => c.classList.remove('active'));
            optQuintuple.closest('.option-radio-card')?.classList.add('active');
        }

        optionBonusCheckbox.disabled = false;
        optionBonusCheckbox.checked = true;

        initializeNewGame();
        showToast("Partie test rapide (5J, 5 abandons, bonus activé) démarrée.", "success");
    });

    // 2. Remplissage automatique de la manche courante
    autoFillScoresBtn.addEventListener('click', () => {
        if (!gameScreen.classList.contains('active-screen')) {
            showToast("Lancez une partie pour utiliser le remplissage automatique.", "warning");
            return;
        }

        const currentCards = gameState.roundCardSequence[gameState.currentRound];

        if (gameState.currentPhase === 'bidding') {
            // Remplissage d'annonces valides et variées
            const inputs = bidsInputsDiv.querySelectorAll('.stepper-input:not(:disabled)');
            let remainingCards = currentCards;

            inputs.forEach((inp, idx) => {
                if (idx === inputs.length - 1) {
                    inp.value = Math.max(0, Math.min(currentCards, remainingCards));
                } else {
                    const pick = Math.floor(Math.random() * Math.min(3, remainingCards + 1));
                    inp.value = pick;
                    remainingCards -= pick;
                }
            });

            updateTotalBids();
            showToast("Annonces auto-remplies pour cette manche.", "info");
        } else if (gameState.currentPhase === 'tricks') {
            // Remplissage de levées dont la somme = EXACTEMENT currentCards
            const roundData = gameState.roundHistory[gameState.currentRound];
            const bids = roundData ? roundData.bids : {};
            const activePlayers = gameState.players.filter(p => bids[p.name] !== 'A');

            let remainingTricks = currentCards;
            const assigned = {};

            activePlayers.forEach((p, idx) => {
                if (idx === activePlayers.length - 1) {
                    assigned[p.id] = Math.max(0, remainingTricks);
                } else {
                    const bid = bids[p.name] || 0;
                    // 70% de chance de respecter l'annonce si possible
                    let made = (Math.random() < 0.7) ? Math.min(bid, remainingTricks) : Math.floor(Math.random() * (remainingTricks + 1));
                    assigned[p.id] = made;
                    remainingTricks -= made;
                }
            });

            // Ajustement si somme != currentCards
            let sum = Object.values(assigned).reduce((a, b) => a + b, 0);
            let diff = currentCards - sum;
            if (activePlayers.length > 0 && diff !== 0) {
                const lastId = activePlayers[activePlayers.length - 1].id;
                assigned[lastId] = Math.max(0, assigned[lastId] + diff);
            }

            activePlayers.forEach(p => {
                const inp = document.getElementById(`trick-player-${p.id}`);
                if (inp) inp.value = assigned[p.id];
            });

            updateTotalTricksMade();
            showToast("Levées auto-remplies (somme exacte validée).", "info");
        }
    });

    // 3. Simuler jusqu'à la fin de la partie
    simulateToEndBtn.addEventListener('click', async () => {
        if (!gameScreen.classList.contains('active-screen')) {
            showToast("Lancez d'abord une partie pour simuler la fin.", "warning");
            return;
        }

        const ok = await showConfirmDialog("Simulation Complète", "Voulez-vous simuler automatiquement toutes les manches restantes jusqu'à la fin ?");
        if (!ok) return;

        showToast("Simulation accélérée en cours...", "info");

        while (gameState.currentRound < gameState.totalRounds) {
            const currentCards = gameState.roundCardSequence[gameState.currentRound];
            const currentBids = {};
            const currentTricks = {};

            // Déterminer 0 ou 1 abandon si disponible
            let abandonedId = null;
            if (gameState.gameOptions.abandons > 0 && Math.random() < 0.25) {
                const isAscent = gameState.currentRound <= gameState.peakRound;
                const candidate = gameState.players.find(p => {
                    const used = isAscent ? p.abandonsUsedAscent : p.abandonsUsedDescent;
                    return used < gameState.gameOptions.abandons;
                });
                if (candidate) {
                    abandonedId = candidate.id;
                    candidate.totalAbandons++;
                    if (isAscent) candidate.abandonsUsedAscent++;
                    else candidate.abandonsUsedDescent++;
                }
            }

            // Générer annonces
            gameState.players.forEach(p => {
                if (p.id === abandonedId) {
                    currentBids[p.name] = 'A';
                } else {
                    currentBids[p.name] = Math.floor(Math.random() * Math.min(3, currentCards + 1));
                }
            });

            // Générer levées qui somment exactement à currentCards
            const active = gameState.players.filter(p => p.id !== abandonedId);
            let rem = currentCards;

            active.forEach((p, idx) => {
                if (idx === active.length - 1) {
                    currentTricks[p.name] = Math.max(0, rem);
                } else {
                    const bid = currentBids[p.name];
                    const val = (Math.random() < 0.6) ? Math.min(bid, rem) : Math.floor(Math.random() * (rem + 1));
                    currentTricks[p.name] = val;
                    rem -= val;
                }
            });

            // Fix discrepancy
            let sum = active.reduce((acc, p) => acc + currentTricks[p.name], 0);
            if (sum !== currentCards && active.length > 0) {
                currentTricks[active[active.length - 1].name] += (currentCards - sum);
            }

            if (abandonedId !== null) {
                currentTricks[gameState.players[abandonedId].name] = 0;
            }

            // Save round
            gameState.roundHistory[gameState.currentRound] = {
                roundNum: gameState.currentRound + 1,
                cards: currentCards,
                dealerIndex: gameState.currentDealerIndex,
                dealerName: gameState.players[gameState.currentDealerIndex].name,
                bids: currentBids,
                tricks: currentTricks,
                scoresChange: null,
                scoresAfter: null,
                reversalInfo: null
            };

            calculateRoundScores();
            gameState.currentRound++;
            gameState.currentDealerIndex = (gameState.currentDealerIndex + 1) % gameState.numPlayers;
        }

        endGame();
        showToast("Simulation terminée ! Voici les résultats complets.", "success");
    });

    // --- PWA Service Worker & Système de Mise à Jour Forcée ---
    const forceSwUpdateBtn = document.getElementById('force-sw-update-btn');
    let swRegistration = null;

    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js').then((reg) => {
            swRegistration = reg;

            // Détection d'une nouvelle version installée en attente
            reg.addEventListener('updatefound', () => {
                const newWorker = reg.installing;
                if (!newWorker) return;
                newWorker.addEventListener('statechange', () => {
                    if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                        notifyUpdateAvailable(newWorker);
                    }
                });
            });

            // Si déjà une version en attente
            if (reg.waiting && navigator.serviceWorker.controller) {
                notifyUpdateAvailable(reg.waiting);
            }
        }).catch(err => console.log('SW registration error:', err));

        let refreshing = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
            if (!refreshing) {
                refreshing = true;
                window.location.reload();
            }
        });
    }

    function notifyUpdateAvailable(worker) {
        const toast = document.createElement('div');
        toast.className = 'toast toast-warning';
        toast.style.pointerEvents = 'auto';
        toast.innerHTML = `
            <i class="fas fa-arrows-rotate fa-spin"></i>
            <div style="flex: 1;">
                <div><strong>Mise à jour disponible !</strong></div>
                <div style="font-size: 0.775rem; color: var(--text-muted);">Nouvelle version prête à être activée</div>
            </div>
            <button id="toast-sw-update-btn" class="btn btn-warning btn-chip" style="margin: 0; padding: 4px 10px; font-size: 0.775rem;">Mettre à jour</button>
        `;
        document.getElementById('toast-container')?.appendChild(toast);

        document.getElementById('toast-sw-update-btn')?.addEventListener('click', () => {
            worker.postMessage({ action: 'skipWaiting' });
        });
    }

    async function forceAppUpdate() {
        showToast("Purge du cache et mise à jour forcée...", "info");
        try {
            if ('caches' in window) {
                const cacheKeys = await caches.keys();
                await Promise.all(cacheKeys.map(k => caches.delete(k)));
            }
            if (swRegistration) {
                if (swRegistration.waiting) {
                    swRegistration.waiting.postMessage({ action: 'skipWaiting' });
                }
                await swRegistration.update();
            }
            if (navigator.serviceWorker && navigator.serviceWorker.controller) {
                navigator.serviceWorker.controller.postMessage({ action: 'cleanCache' });
            }
        } catch (e) {
            console.error('Erreur force update:', e);
        }
        setTimeout(() => {
            window.location.reload(true);
        }, 500);
    }

    if (forceSwUpdateBtn) {
        forceSwUpdateBtn.addEventListener('click', forceAppUpdate);
    }

    // --- Initialisation au Chargement ---
    generatePlayerNameInputs();
    checkExistingGameBanner();
    showScreen('setup-screen');
});

document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
        try {
            const plugin = window.Capacitor?.Plugins?.DFWWidget;
            if (!plugin?.updateWidget) return;
            const raw = localStorage.getItem('escalierGameState_v2');
            if (!raw) return;
            const gs = JSON.parse(raw);
            const players = Array.isArray(gs.players) ? gs.players : [];
            const hasActive = players.length > 0 && gs.currentRound < gs.totalRounds;
            const roundNum = hasActive ? (gs.currentRound + 1) : 1;
            const cards = Array.isArray(gs.roundCardSequence) && gs.roundCardSequence[gs.currentRound] ? gs.roundCardSequence[gs.currentRound] : 1;
            const sorted = [...players].sort((a, b) => (b.score || 0) - (a.score || 0));
            const phaseLabel = hasActive ? (gs.currentPhase === 'tricks' ? 'Plis' : 'Enchères') : 'Prêt';
            plugin.updateWidget({
                roundLabel: hasActive ? `Manche ${roundNum}/${gs.totalRounds}` : 'Aucune manche active',
                roundShort: `R${roundNum}`,
                phaseLabel: hasActive ? `${phaseLabel} · ${cards} cartes` : 'Prêt',
                cardsCount: String(cards),
                topScore: sorted[0] ? String(sorted[0].score || 0) : '0',
                leaderLine: sorted[0] ? `1er : ${sorted[0].name} (${sorted[0].score || 0} pts)` : 'Lancez une partie dans UpDown',
                playersLine: sorted.slice(0, 3).map((p) => `${p.name} ${p.score || 0}`).join(' · ') || 'Touchez pour ouvrir UpDown'
            }).catch(() => {});
        } catch (_) {}
    }
});
