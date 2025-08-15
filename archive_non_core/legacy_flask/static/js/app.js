// Reddit Scraper Pro - Frontend Application

class RedditScraperApp {
    constructor() {
        this.socket = null;
        this.isRunning = false;
        this.startTime = null;
        this.timerInterval = null;
        this.initializeSocket();
        this.bindEvents();
        this.setupPresets();
    }

    initializeSocket() {
        this.socket = io();
        
        this.socket.on('connect', () => {
            this.addLog('Connected to server', 'success');
        });
        
        this.socket.on('disconnect', () => {
            this.addLog('Disconnected from server', 'error');
        });
        
        this.socket.on('status', (data) => {
            this.addLog(data.message, 'info');
        });
        
        this.socket.on('progress', (data) => {
            this.updateProgress(data.current, data.total, data.message);
        });
        
        this.socket.on('complete', (data) => {
            this.onScrapingComplete(data);
        });
        
        this.socket.on('error', (data) => {
            this.addLog(data.message, 'error');
            this.stopScraping();
        });
    }

    bindEvents() {
        // Source type changes
        document.querySelectorAll('input[name="source_type"]').forEach(radio => {
            radio.addEventListener('change', (e) => this.onSourceTypeChange(e.target.value));
        });
        
        // Test button
        document.getElementById('test-btn').addEventListener('click', () => this.testConfiguration());
        
        // Start button
        document.getElementById('start-btn').addEventListener('click', () => this.startScraping());
        
        // Download button
        document.getElementById('download-btn')?.addEventListener('click', () => this.downloadResults());
    }

    setupPresets() {
        document.querySelectorAll('.preset-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const preset = e.target.dataset.preset;
                this.applyPreset(preset);
            });
        });
    }

    onSourceTypeChange(type) {
        const categorySection = document.getElementById('category-section');
        const timeFilterSection = document.getElementById('time-filter-section');
        const searchOptions = document.getElementById('search-options');
        const sourceInput = document.getElementById('source');
        
        // Reset visibility
        categorySection.style.display = 'block';
        timeFilterSection.style.display = 'block';
        searchOptions.style.display = 'none';
        
        switch(type) {
            case 'subreddit':
                sourceInput.placeholder = 'e.g., AskReddit, technology, science';
                break;
            case 'user':
                sourceInput.placeholder = 'e.g., spez, AutoModerator';
                categorySection.style.display = 'none';
                timeFilterSection.style.display = 'none';
                break;
            case 'search':
                sourceInput.placeholder = 'e.g., technology (subreddit for search)';
                searchOptions.style.display = 'block';
                categorySection.style.display = 'none';
                break;
        }
    }

    applyPreset(preset) {
        switch(preset) {
            case 'quick-sample':
                document.getElementById('limit').value = 10;
                document.getElementById('fetch-comments').checked = false;
                document.querySelector('input[value="hot"]').checked = true;
                document.querySelector('input[value="top"]').checked = false;
                document.querySelector('input[value="new"]').checked = false;
                this.addLog('Applied Quick Sample preset', 'info');
                break;
                
            case 'top-posts':
                document.getElementById('limit').value = 50;
                document.getElementById('fetch-comments').checked = true;
                document.querySelector('input[value="hot"]').checked = false;
                document.querySelector('input[value="top"]').checked = true;
                document.querySelector('input[value="new"]').checked = false;
                document.getElementById('time-filter').value = 'all';
                this.addLog('Applied Top Posts preset', 'info');
                break;
                
            case 'full-archive':
                document.getElementById('limit').value = 100;
                document.getElementById('fetch-comments').checked = true;
                document.querySelector('input[value="hot"]').checked = true;
                document.querySelector('input[value="top"]').checked = true;
                document.querySelector('input[value="new"]').checked = true;
                this.addLog('Applied Full Archive preset', 'info');
                break;
                
            case 'search-mode':
                document.querySelector('input[value="search"]').checked = true;
                this.onSourceTypeChange('search');
                document.getElementById('limit').value = 25;
                this.addLog('Applied Search Mode preset', 'info');
                break;
        }
    }

    getConfiguration() {
        const config = {
            source_type: document.querySelector('input[name="source_type"]:checked').value,
            source: document.getElementById('source').value.trim(),
            limit: parseInt(document.getElementById('limit').value),
            fetch_comments: document.getElementById('fetch-comments').checked,
            time_filter: document.getElementById('time-filter').value,
            categories: [],
            output_format: []
        };
        
        // Get selected categories
        document.querySelectorAll('input[name="category"]:checked').forEach(cb => {
            config.categories.push(cb.value);
        });
        
        // Get output formats
        document.querySelectorAll('input[name="output-format"]:checked').forEach(cb => {
            config.output_format.push(cb.value);
        });
        
        // Search specific options
        if (config.source_type === 'search') {
            config.search_query = document.getElementById('search-query').value.trim();
            config.search_in_subreddit = document.getElementById('search-in-subreddit').checked;
        }
        
        // Advanced options
        const minScore = document.getElementById('min-score').value;
        const minComments = document.getElementById('min-comments').value;
        
        if (minScore) config.min_score = parseInt(minScore);
        if (minComments) config.min_comments = parseInt(minComments);
        
        config.include_deleted = document.getElementById('include-deleted').checked;
        config.save_images = document.getElementById('save-images').checked;
        
        return config;
    }

    validateConfiguration(config) {
        if (!config.source) {
            alert('Please enter a source (subreddit, username, or search query)');
            return false;
        }
        
        if (config.source_type === 'search' && !config.search_query) {
            alert('Please enter a search query');
            return false;
        }
        
        if (config.limit < 1 || config.limit > 1000) {
            alert('Number of posts must be between 1 and 1000');
            return false;
        }
        
        if (config.output_format.length === 0) {
            alert('Please select at least one output format');
            return false;
        }
        
        return true;
    }

    async testConfiguration() {
        const config = this.getConfiguration();
        
        if (!this.validateConfiguration(config)) {
            return;
        }
        
        const testBtn = document.getElementById('test-btn');
        testBtn.disabled = true;
        testBtn.textContent = 'Testing...';
        
        this.addLog('Testing configuration...', 'info');
        
        try {
            const response = await fetch('/api/test', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(config)
            });
            
            const result = await response.json();
            
            const testResults = document.getElementById('test-results');
            const testContent = testResults.querySelector('.test-content');
            
            if (result.success) {
                testContent.innerHTML = `
                    <div class="test-success">Test Successful</div>
                    <p>${result.message}</p>
                    ${result.sample ? `
                        <div style="margin-top: 10px;">
                            <strong>Sample Post:</strong><br>
                            Title: ${result.sample.title}<br>
                            Author: u/${result.sample.author}<br>
                            Comments: ${result.sample.comments}
                        </div>
                    ` : ''}
                `;
                this.addLog('Test successful. Ready to scrape.', 'success');
            } else {
                testContent.innerHTML = `
                    <div class="test-error">Test Failed</div>
                    <p>${result.error}</p>
                `;
                this.addLog(`Test failed: ${result.error}`, 'error');
            }
            
            testResults.style.display = 'block';
            
        } catch (error) {
            this.addLog(`Test error: ${error.message}`, 'error');
        } finally {
            testBtn.disabled = false;
            testBtn.textContent = 'Test Configuration';
        }
    }

    async startScraping() {
        if (this.isRunning) {
            alert('Scraping is already in progress');
            return;
        }
        
        const config = this.getConfiguration();
        
        if (!this.validateConfiguration(config)) {
            return;
        }
        
        this.isRunning = true;
        this.startTime = Date.now();
        
        // Update UI
        document.getElementById('start-btn').disabled = true;
        document.getElementById('test-btn').disabled = true;
        document.getElementById('progress-section').style.display = 'block';
        document.getElementById('stats-section').style.display = 'block';
        document.getElementById('download-section').style.display = 'none';
        
        // Start timer
        this.startTimer();
        
        this.addLog(`Starting scrape of ${config.source}...`, 'info');
        
        try {
            const response = await fetch('/api/scrape', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(config)
            });
            
            const result = await response.json();
            
            if (!result.success) {
                throw new Error(result.error);
            }
            
        } catch (error) {
            this.addLog(`Error: ${error.message}`, 'error');
            this.stopScraping();
        }
    }

    updateProgress(current, total, message) {
        const percentage = Math.round((current / total) * 100);
        
        document.getElementById('progress-bar').style.width = `${percentage}%`;
        document.getElementById('progress-text').textContent = `${current} / ${total}`;
        document.getElementById('progress-percentage').textContent = `${percentage}%`;
        document.getElementById('current-task').textContent = message || '';
        
        // Update stats
        this.updateStats();
    }

    async updateStats() {
        try {
            const response = await fetch('/api/status');
            const data = await response.json();
            
            document.getElementById('stat-posts').textContent = data.stats.posts_fetched || 0;
            document.getElementById('stat-comments').textContent = data.stats.comments_fetched || 0;
            document.getElementById('stat-failed').textContent = data.stats.failed || 0;
            
        } catch (error) {
            console.error('Error updating stats:', error);
        }
    }

    startTimer() {
        this.timerInterval = setInterval(() => {
            const elapsed = Math.floor((Date.now() - this.startTime) / 1000);
            const minutes = Math.floor(elapsed / 60);
            const seconds = elapsed % 60;
            document.getElementById('stat-time').textContent = 
                minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
        }, 1000);
    }

    onScrapingComplete(data) {
        this.stopScraping();
        
        this.addLog(data.message, 'success');
        this.addLog(`Total posts: ${data.stats.posts_fetched}`, 'info');
        this.addLog(`Total comments: ${data.stats.comments_fetched}`, 'info');
        
        // Show download section
        document.getElementById('download-section').style.display = 'block';
        
        // Store download URL
        this.downloadUrl = data.download_url;
        
        // Store the path for the AI assistant
        if (data.download_url) {
            // Extract path from download URL
            const pathMatch = data.download_url.match(/file=(.+?)\.zip/);
            if (pathMatch) {
                const outputPath = pathMatch[1];
                localStorage.setItem('lastScrapedPath', outputPath);
            }
        }
    }

    stopScraping() {
        this.isRunning = false;
        
        // Clear timer
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        
        // Re-enable buttons
        document.getElementById('start-btn').disabled = false;
        document.getElementById('test-btn').disabled = false;
    }

    downloadResults() {
        if (this.downloadUrl) {
            window.location.href = this.downloadUrl;
            this.addLog('Download started', 'success');
        }
    }

    addLog(message, type = 'info') {
        const logContainer = document.getElementById('log-messages');
        const entry = document.createElement('div');
        entry.className = `log-entry ${type}`;
        
        const timestamp = new Date().toLocaleTimeString();
        entry.textContent = `[${timestamp}] ${message}`;
        
        logContainer.appendChild(entry);
        logContainer.scrollTop = logContainer.scrollHeight;
        
        // Keep only last 100 messages
        while (logContainer.children.length > 100) {
            logContainer.removeChild(logContainer.firstChild);
        }
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new RedditScraperApp();
});