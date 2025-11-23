class ForexCalculator {
    constructor() {
        this.initializeEventListeners();
        this.calculate(); // Initial calculation
    }

    initializeEventListeners() {
        document.getElementById('calculateBtn').addEventListener('click', () => this.calculate());
        
        // Recalculate when any input changes
        const inputs = document.querySelectorAll('input, select');
        inputs.forEach(input => {
            input.addEventListener('input', () => this.calculate());
        });
    }

    calculate() {
        try {
            // Get input values
            const currencyPair = document.getElementById('currencyPair').value;
            const currentPrice = parseFloat(document.getElementById('currentPrice').value);
            const initialBalance = parseFloat(document.getElementById('initialBalance').value);
            const riskPercent = parseFloat(document.getElementById('riskPercent').value);
            const stopLossPips = parseFloat(document.getElementById('stopLossPips').value);
            const takeProfitPips = parseFloat(document.getElementById('takeProfitPips').value);
            const leverage = parseInt(document.getElementById('leverage').value);
            const commission = parseFloat(document.getElementById('commission').value) / 100;

            // Validate inputs
            if (!this.validateInputs(currencyPair, currentPrice, initialBalance, riskPercent, 
                                   stopLossPips, takeProfitPips, leverage, commission)) {
                return;
            }

            // Calculate pip size
            const isJPY = currencyPair.includes('JPY');
            const pipSize = isJPY ? 0.01 : 0.0001;

            // Calculate risk amount
            const riskAmount = initialBalance * (riskPercent / 100);

            // Calculate pip value (simplified)
            const pipValuePerStandardLot = this.calculatePipValue(currencyPair, currentPrice);

            // Calculate lot size
            const lotSize = this.calculateLotSize(riskAmount, stopLossPips, pipValuePerStandardLot);

            // Calculate position size
            const positionSize = lotSize * 100000;

            // Calculate margin required
            const marginRequired = (positionSize * currentPrice) / leverage;

            // Calculate stop loss and take profit prices
            const { stopLossPrice, takeProfitPrice } = this.calculateSLTP(
                currentPrice, stopLossPips, takeProfitPips, pipSize, true // assuming long position
            );

            // Calculate risk/reward ratio
            const riskRewardRatio = (takeProfitPips / stopLossPips).toFixed(2);

            // Calculate commission cost
            const commissionCost = positionSize * currentPrice * commission;

            // Calculate margin levels
            const freeMargin = initialBalance - marginRequired;
            const marginLevel = marginRequired > 0 ? (initialBalance / marginRequired) * 100 : 0;

            // Display results
            this.displayResults({
                pipSize,
                riskAmount,
                lotSize,
                positionSize,
                marginRequired,
                stopLossPrice,
                takeProfitPrice,
                riskRewardRatio,
                commissionCost,
                freeMargin,
                marginLevel
            });

            // Show warnings
            this.showWarnings(marginLevel, freeMargin, marginRequired, initialBalance);

        } catch (error) {
            console.error('Calculation error:', error);
            this.displayError('An error occurred during calculation. Please check your inputs.');
        }
    }

    validateInputs(currencyPair, currentPrice, initialBalance, riskPercent, 
                  stopLossPips, takeProfitPips, leverage, commission) {
        if (currentPrice <= 0) {
            this.displayError('Current price must be greater than 0');
            return false;
        }
        if (initialBalance < 100) {
            this.displayError('Initial balance must be at least $100');
            return false;
        }
        if (riskPercent < 0.1 || riskPercent > 5) {
            this.displayError('Risk percentage must be between 0.1% and 5%');
            return false;
        }
        if (stopLossPips < 5 || stopLossPips > 100) {
            this.displayError('Stop loss must be between 5 and 100 pips');
            return false;
        }
        if (takeProfitPips < 10) {
            this.displayError('Take profit must be at least 10 pips');
            return false;
        }
        if (leverage < 1 || leverage > 100) {
            this.displayError('Leverage must be between 1:1 and 100:1');
            return false;
        }
        return true;
    }

    calculatePipValue(currencyPair, currentPrice) {
        // Simplified pip value calculation
        if (currencyPair.includes('JPY')) {
            return 1000 / currentPrice; // For JPY pairs
        } else {
            return 10.0; // For other major pairs
        }
    }

    calculateLotSize(riskAmount, stopLossPips, pipValuePerStandardLot) {
        let lotSize = riskAmount / (stopLossPips * pipValuePerStandardLot);
        
        // Apply reasonable bounds
        lotSize = Math.max(0.01, Math.min(lotSize, 50.0));
        
        // Round to valid lot sizes (0.01 increments)
        return Math.round(lotSize * 100) / 100;
    }

    calculateSLTP(currentPrice, stopLossPips, takeProfitPips, pipSize, isLong) {
        const pipMultiplier = pipSize;
        let stopLossPrice, takeProfitPrice;

        if (isLong) {
            stopLossPrice = currentPrice - (stopLossPips * pipMultiplier);
            takeProfitPrice = currentPrice + (takeProfitPips * pipMultiplier);
        } else {
            stopLossPrice = currentPrice + (stopLossPips * pipMultiplier);
            takeProfitPrice = currentPrice - (takeProfitPips * pipMultiplier);
        }

        return {
            stopLossPrice: stopLossPrice.toFixed(5),
            takeProfitPrice: takeProfitPrice.toFixed(5)
        };
    }

    displayResults(results) {
        document.getElementById('pipSize').textContent = results.pipSize.toFixed(5);
        document.getElementById('riskAmount').textContent = `$${results.riskAmount.toFixed(2)}`;
        document.getElementById('lotSize').textContent = results.lotSize.toFixed(2);
        document.getElementById('positionSize').textContent = results.positionSize.toLocaleString();
        document.getElementById('marginRequired').textContent = `$${results.marginRequired.toFixed(2)}`;
        document.getElementById('stopLossPrice').textContent = results.stopLossPrice;
        document.getElementById('takeProfitPrice').textContent = results.takeProfitPrice;
        document.getElementById('riskRewardRatio').textContent = `${results.riskRewardRatio}:1`;
        document.getElementById('commissionCost').textContent = `$${results.commissionCost.toFixed(2)}`;
        document.getElementById('freeMargin').textContent = `$${results.freeMargin.toFixed(2)}`;
        document.getElementById('marginLevel').textContent = `${results.marginLevel.toFixed(2)}%`;
    }

    showWarnings(marginLevel, freeMargin, marginRequired, initialBalance) {
        const warningsContainer = document.getElementById('warnings');
        warningsContainer.innerHTML = '';

        const warnings = [];

        if (marginLevel < 100) {
            warnings.push({
                message: '⚠️ Warning: Margin Level below 100% - High risk of margin call!',
                level: 'high'
            });
        } else if (marginLevel < 200) {
            warnings.push({
                message: '⚠️ Caution: Margin Level below 200% - Monitor your positions closely',
                level: 'medium'
            });
        }

        if (freeMargin < marginRequired) {
            warnings.push({
                message: '❌ Insufficient Free Margin for new trade!',
                level: 'high'
            });
        }

        if (marginRequired > initialBalance * 0.5) {
            warnings.push({
                message: '💡 Consider reducing position size - Using more than 50% of account',
                level: 'medium'
            });
        }

        if (warnings.length === 0) {
            warnings.push({
                message: '✅ All parameters are within safe limits',
                level: 'low'
            });
        }

        warnings.forEach(warning => {
            const warningElement = document.createElement('div');
            warningElement.className = `warning ${warning.level}`;
            warningElement.textContent = warning.message;
            warningsContainer.appendChild(warningElement);
        });
    }

    displayError(message) {
        const warningsContainer = document.getElementById('warnings');
        warningsContainer.innerHTML = `<div class="warning high">${message}</div>`;
    }
}

// Initialize the calculator when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new ForexCalculator();
});

// Add service worker for PWA functionality (optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
        navigator.serviceWorker.register('/sw.js').then(function(registration) {
            console.log('ServiceWorker registration successful');
        }, function(err) {
            console.log('ServiceWorker registration failed: ', err);
        });
    });
}