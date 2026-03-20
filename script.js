const video = document.getElementById('myVideo');
const canvas = document.getElementById('myCanvas');
// Tối ưu hóa cho chip M4 bằng thuộc tính willReadFrequently
const ctx = canvas.getContext('2d', { willReadFrequently: true });

function syncCanvasSize() {
    if (video.videoWidth) {
        canvas.width = video.videoWidth;   // Lấy đúng chiều rộng gốc của video
        canvas.height = video.videoHeight; // Lấy đúng chiều cao gốc của video
        console.log(`Canvas synced to: ${canvas.width}x${canvas.height}`);
    }
}

// Thiết lập kích thước canvas bằng video khi video đã load xong metadata
video.addEventListener('loadedmetadata', () => {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
});

video.addEventListener('play', () => {
    function step() {
        if (video.paused || video.ended) return;

        // 1. Vẽ frame video hiện tại lên canvas
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        // 2. Lấy dữ liệu pixel (RGBA)
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        
        // 3. Xử lý Sobel Operator
        // Thuật toán này cần đọc dữ liệu từ imageData và ghi vào một mảng mới
        const sobelData = sobelFilter(imageData);

        // 4. Vẽ lại dữ liệu biên cạnh lên canvas
        ctx.putImageData(sobelData, 0, 0);

        // 5. Lặp lại
        requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
});

/**
 * Thuật toán Sobel Edge Detection
 * @param {ImageData} imageData Dữ liệu pixel RGBA từ canvas
 * @returns {ImageData} Dữ liệu pixel mới chỉ chứa biên cạnh
 */
function sobelFilter(imageData) {
    const width = imageData.width;
    const height = imageData.height;
    const data = imageData.data;

    // Tạo mảng chứa kết quả (RGBA)
    const output = ctx.createImageData(width, height);
    const outputData = output.data;

    // Kernel Sobel theo chiều ngang (Gx) và chiều dọc (Gy)
    const kernelX = [
        -1, 0, 1,
        -2, 0, 2,
        -1, 0, 1
    ];
    const kernelY = [
        -1, -2, -1,
        0,  0,  0,
        1,  2,  1
    ];

    // Hàm bổ trợ để lấy độ sáng (Grayscale) của pixel tại (x, y)
    // Tối ưu bằng cách tính toán index trực tiếp
    const getGrayscale = (x, y) => {
        if (x < 0 || x >= width || y < 0 || y >= height) return 0;
        const index = (y * width + x) * 4;
        // Công thức tính Grayscale chuẩn: 0.2126R + 0.7152G + 0.0722B
        return 0.2126 * data[index] + 0.7152 * data[index + 1] + 0.0722 * data[index + 2];
    };

    // Duyệt qua từng pixel (bỏ qua đường viền 1 pixel để tránh lỗi index)
    for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
            let pixelX = 0;
            let pixelY = 0;

            // Áp dụng Kernel 3x3
            for (let ky = -1; ky <= 1; ky++) {
                for (let kx = -1; kx <= 1; kx++) {
                    const grayscale = getGrayscale(x + kx, y + ky);
                    const kernelIndex = (ky + 1) * 3 + (kx + 1);

                    pixelX += grayscale * kernelX[kernelIndex];
                    pixelY += grayscale * kernelY[kernelIndex];
                }
            }

            // Tính tổng độ lớn của Gradient (Magnitude)
            // Magnitude = sqrt(Gx^2 + Gy^2)
            let magnitude = Math.sqrt(pixelX * pixelX + pixelY * pixelY);

            // Giới hạn giá trị trong khoảng [0, 255]
            if (magnitude > 255) magnitude = 255;

            // Ghi vào mảng output (màu trắng cho biên, nền đen)
            const outputIndex = (y * width + x) * 4;
            outputData[outputIndex]     = magnitude; // R
            outputData[outputIndex + 1] = magnitude; // G
            outputData[outputIndex + 2] = magnitude; // B
            outputData[outputIndex + 3] = 255;       // Alpha (không trong suốt)
        }
    }
    video.addEventListener('loadedmetadata', syncCanvasSize);

video.addEventListener('play', () => {
    // Đảm bảo kích thước đã được đồng bộ trước khi bắt đầu xử lý
    syncCanvasSize();

    function step() {
        if (video.paused || video.ended) return;

        // Vẽ frame từ video nguồn lên canvas theo đúng kích thước đã sync
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        // Lấy dữ liệu và chạy thuật toán Sobel
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const sobelData = sobelFilter(imageData);
        
        // Ghi dữ liệu đã xử lý ngược lại Canvas
        ctx.putImageData(sobelData, 0, 0);

        requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
});

    return output;
}