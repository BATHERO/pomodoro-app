/**
 * 番茄钟应用 JavaScript 代码
 * 包含倒计时逻辑和记录管理逻辑
 */

// DOM 元素
const timerElement = document.getElementById('timer');
const timerCircle = document.querySelector('.timer-circle');
const startBtn = document.getElementById('start-btn');
const pauseBtn = document.getElementById('pause-btn');
const resetBtn = document.getElementById('reset-btn');
const completeBtn = document.getElementById('complete-btn');
const interruptBtn = document.getElementById('interrupt-btn');
const recordsList = document.getElementById('records-list');
const clearBtn = document.getElementById('clear-btn');

// 番茄钟状态
const TIMER_STATUS = {
    IDLE: 'idle',
    RUNNING: 'running',
    PAUSED: 'paused',
    FINISHED: 'finished'
};

// 番茄钟设置
const DEFAULT_TIME = 30 * 60; // 25分钟（秒）

// 应用状态
let timerState = TIMER_STATUS.IDLE;
let remainingTime = DEFAULT_TIME;
let timerInterval = null;
let startTime = null;
let pauseTime = null;

// 初始化应用
function initApp() {
    updateTimerDisplay();
    loadRecords();
    setupEventListeners();
}

// 设置事件监听器
function setupEventListeners() {
    startBtn.addEventListener('click', startTimer);
    pauseBtn.addEventListener('click', pauseTimer);
    resetBtn.addEventListener('click', resetTimer);
    completeBtn.addEventListener('click', completeSession);
    interruptBtn.addEventListener('click', interruptSession);
    clearBtn.addEventListener('click', clearRecords);
}

// 开始计时器
function startTimer() {
    if (timerState === TIMER_STATUS.IDLE || timerState === TIMER_STATUS.PAUSED) {
        timerState = TIMER_STATUS.RUNNING;
        timerCircle.classList.add('active');
        timerCircle.classList.remove('finished');
        
        // 如果是从暂停状态恢复，需要调整剩余时间
        if (timerState === TIMER_STATUS.PAUSED && pauseTime) {
            const pausedDuration = Math.floor((Date.now() - pauseTime) / 1000);
            remainingTime = Math.max(0, remainingTime - pausedDuration);
        }
        
        startTime = Date.now() - (DEFAULT_TIME - remainingTime) * 1000;
        
        timerInterval = setInterval(() => {
            remainingTime--;
            updateTimerDisplay();
            
            if (remainingTime <= 0) {
                finishTimer();
            }
        }, 1000);
        
        updateButtonStates();
    }
}

// 暂停计时器
function pauseTimer() {
    if (timerState === TIMER_STATUS.RUNNING) {
        timerState = TIMER_STATUS.PAUSED;
        clearInterval(timerInterval);
        pauseTime = Date.now();
        timerCircle.classList.remove('active');
        updateButtonStates();
    }
}

// 重置计时器
function resetTimer() {
    clearInterval(timerInterval);
    timerState = TIMER_STATUS.IDLE;
    remainingTime = DEFAULT_TIME;
    timerCircle.classList.remove('active', 'finished');
    updateTimerDisplay();
    updateButtonStates();
}

// 完成计时器
function finishTimer() {
    clearInterval(timerInterval);
    timerState = TIMER_STATUS.FINISHED;
    remainingTime = 0;
    timerCircle.classList.add('finished');
    timerCircle.classList.remove('active');
    updateTimerDisplay();
    updateButtonStates();
    
    // 播放提示音
    playNotificationSound();
    
    // 记录完成的会话
    addRecord(DEFAULT_TIME, 'completed');
}

// 手动完成会话
function completeSession() {
    if (timerState === TIMER_STATUS.RUNNING || timerState === TIMER_STATUS.PAUSED) {
        clearInterval(timerInterval);
        const duration = DEFAULT_TIME - remainingTime;
        timerState = TIMER_STATUS.IDLE;
        remainingTime = DEFAULT_TIME;
        timerCircle.classList.remove('active', 'finished');
        updateTimerDisplay();
        updateButtonStates();
        
        // 记录完成的会话
        addRecord(duration, 'completed');
    }
}

// 中断会话
function interruptSession() {
    if (timerState === TIMER_STATUS.RUNNING || timerState === TIMER_STATUS.PAUSED) {
        clearInterval(timerInterval);
        const duration = DEFAULT_TIME - remainingTime;
        timerState = TIMER_STATUS.IDLE;
        remainingTime = DEFAULT_TIME;
        timerCircle.classList.remove('active', 'finished');
        updateTimerDisplay();
        updateButtonStates();
        
        // 只有当计时超过10秒时才记录中断
        if (duration > 10) {
            addRecord(duration, 'interrupted');
        }
    }
}

// 更新计时器显示
function updateTimerDisplay() {
    const minutes = Math.floor(remainingTime / 60);
    const seconds = remainingTime % 60;
    timerElement.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

// 更新按钮状态
function updateButtonStates() {
    switch (timerState) {
        case TIMER_STATUS.IDLE:
            startBtn.disabled = false;
            pauseBtn.disabled = true;
            break;
        case TIMER_STATUS.RUNNING:
            startBtn.disabled = true;
            pauseBtn.disabled = false;
            break;
        case TIMER_STATUS.PAUSED:
            startBtn.disabled = false;
            pauseBtn.disabled = true;
            break;
        case TIMER_STATUS.FINISHED:
            startBtn.disabled = false;
            pauseBtn.disabled = true;
            break;
    }
}

// 播放通知音
function playNotificationSound() {
    try {
        // 创建音频上下文
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        
        // 创建振荡器
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        // 设置音频参数
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
        oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);
        
        // 设置音量
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        
        // 播放声音
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
    } catch (error) {
        console.error('无法播放通知音:', error);
    }
}

// ===== 记录管理功能 =====

// 添加记录
function addRecord(duration, status) {
    const record = {
        id: Date.now(),
        duration,
        status,
        timestamp: new Date().toISOString()
    };
    
    // 获取现有记录
    const records = getRecords();
    
    // 添加新记录到开头
    records.unshift(record);
    
    // 保存记录
    saveRecords(records);
    
    // 更新记录显示
    renderRecords();
}

// 获取所有记录
function getRecords() {
    try {
        const recordsJson = localStorage.getItem('pomodoroRecords');
        return recordsJson ? JSON.parse(recordsJson) : [];
    } catch (error) {
        console.error('无法获取记录:', error);
        return [];
    }
}

// 保存记录
function saveRecords(records) {
    try {
        localStorage.setItem('pomodoroRecords', JSON.stringify(records));
    } catch (error) {
        console.error('无法保存记录:', error);
    }
}

// 清空记录
function clearRecords() {
    if (confirm('确定要清空所有记录吗？')) {
        localStorage.removeItem('pomodoroRecords');
        renderRecords();
    }
}

// 渲染记录列表
function renderRecords() {
    const records = getRecords();
    
    if (records.length === 0) {
        recordsList.innerHTML = '<div class="empty-state">暂无计时记录</div>';
        return;
    }
    
    recordsList.innerHTML = records.map(record => {
        const durationMinutes = Math.floor(record.duration / 60);
        const durationSeconds = record.duration % 60;
        const formattedDuration = `${durationMinutes.toString().padStart(2, '0')}:${durationSeconds.toString().padStart(2, '0')}`;
        
        const date = new Date(record.timestamp);
        const formattedDate = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')} ${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`;
        
        const statusClass = record.status === 'completed' ? 'status-completed' : 'status-interrupted';
        const statusText = record.status === 'completed' ? '完成' : '中断';
        
        return `
            <div class="record-item">
                <div class="record-info">
                    <div class="record-duration">${formattedDuration}</div>
                    <div class="record-time">${formattedDate}</div>
                </div>
                <div class="record-status ${statusClass}">${statusText}</div>
            </div>
        `;
    }).join('');
}

// 加载记录
function loadRecords() {
    renderRecords();
}

// 初始化应用
document.addEventListener('DOMContentLoaded', initApp);