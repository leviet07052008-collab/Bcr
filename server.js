const express = require('express');
const cors = require('cors');
const baccarat = require('baccarat-analyzer');

const app = express();
app.use(cors());

// Cache kết quả gần nhất để tránh gọi API quá nhiều lần
let lastResult = null;
let lastFetchTime = 0;
const CACHE_DURATION = 2000; // 2 giây

app.get('/api/result', async (req, res) => {
    try {
        const now = Date.now();
        
        // Nếu có cache và chưa hết hạn, trả về luôn
        if (lastResult && (now - lastFetchTime) < CACHE_DURATION) {
            return res.json(lastResult);
        }

        // Gọi API lấy dữ liệu từ bàn SC01 (có thể đổi thành SC02, SC03...)
        const data = await baccarat.fetch({
            game: 'sexy',
            table: 'SC01'
        });

        // Parse JSON từ string
        const parsed = JSON.parse(data.raw);
        
        // Trích xuất kết quả ván gần nhất
        // Cấu trúc JSON có thể thay đổi, cần điều chỉnh nếu cần
        let result = 'WAIT';
        if (parsed && parsed.result) {
            const r = parsed.result.toUpperCase();
            if (r === 'B' || r === 'BANKER') result = 'B';
            else if (r === 'P' || r === 'PLAYER') result = 'P';
            else if (r === 'T' || r === 'TIE') result = 'T';
        }

        lastResult = { result, raw: parsed, timestamp: now };
        lastFetchTime = now;

        res.json(lastResult);
    } catch (error) {
        console.error('Lỗi fetch:', error.message);
        res.status(500).json({ error: error.message, result: 'WAIT' });
    }
});

// Health check cho Render
app.get('/', (req, res) => {
    res.send('Baccarat API Bridge is running');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server chạy trên port ${PORT}`);
});