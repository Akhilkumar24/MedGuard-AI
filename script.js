// ================================
// MEDGUARD AI - ENHANCED VERSION
// ================================

// -------------------------------
// GLOBAL VARIABLES
// -------------------------------
let scamChart;
let currentAnalysis = null; // Store latest analysis for PDF export

// Statistics
let stats = {
    total: 0,
    scams: 0,
    suspicious: 0,
    safe: 0
};

// -------------------------------
// KEYWORDS
// -------------------------------
const highRiskKeywords = [
    "insurance expired",
    "claim rejected",
    "pay immediately",
    "urgent payment",
    "free medical camp",
    "donation required",
    "download report",
    "covid relief",
    "click here"
];

const mediumRiskKeywords = [
    "verify details",
    "update insurance",
    "limited time",
    "urgent",
    "confirm appointment"
];

// -------------------------------
// HTML ELEMENTS
// -------------------------------
const analyzeBtn = document.getElementById("analyzeBtn");
const messageInput = document.getElementById("messageInput");
const resultDiv = document.getElementById("result");
const riskMeter = document.querySelector(".risk-meter");
const riskFill = document.getElementById("riskFill");
const awarenessSection = document.getElementById("awarenessSection");
const awarenessOutput = document.getElementById("awarenessOutput");
const videoBtn = document.getElementById("videoBtn");
const infographicBtn = document.getElementById("infographicBtn");
const socialBtn = document.getElementById("socialBtn");

// NEW: Export button
const exportSection = document.getElementById("exportSection");
const exportPdfBtn = document.getElementById("exportPdfBtn");

// NEW: Image scanner elements
const uploadArea = document.getElementById("uploadArea");
const imageInput = document.getElementById("imageInput");
const imagePreview = document.getElementById("imagePreview");
const previewImg = document.getElementById("previewImg");
const ocrStatus = document.getElementById("ocrStatus");
const scanImageBtn = document.getElementById("scanImageBtn");

// ================================
// NEW FEATURE 1: DASHBOARD & CHART
// ================================

// Initialize Chart
function initChart() {
    const ctx = document.getElementById('scamChart').getContext('2d');
    scamChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Scams Detected', 'Suspicious', 'Safe Messages'],
            datasets: [{
                data: [0, 0, 0],
                backgroundColor: [
                    '#e74c3c',
                    '#f39c12',
                    '#2ecc71'
                ],
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                },
                title: {
                    display: true,
                    text: 'Scam Distribution'
                }
            }
        }
    });
}

// Update statistics
function updateStats(type) {
    stats.total++;
    
    if (type === 'scam') {
        stats.scams++;
    } else if (type === 'suspicious') {
        stats.suspicious++;
    } else {
        stats.safe++;
    }
    
    // Update UI
    document.getElementById('totalScans').textContent = stats.total;
    document.getElementById('scamsDetected').textContent = stats.scams;
    document.getElementById('suspiciousCount').textContent = stats.suspicious;
    document.getElementById('safeCount').textContent = stats.safe;
    
    // Update chart
    scamChart.data.datasets[0].data = [stats.scams, stats.suspicious, stats.safe];
    scamChart.update();
}

// Initialize chart on page load
window.addEventListener('load', initChart);

// ================================
// NEW FEATURE 2: IMAGE/PDF SCANNER
// ================================

// Tab switching
function switchTab(tab) {
    const textTab = document.getElementById('textTab');
    const imageTab = document.getElementById('imageTab');
    const tabBtns = document.querySelectorAll('.tab-btn');
    
    if (tab === 'text') {
        textTab.style.display = 'block';
        imageTab.style.display = 'none';
        tabBtns[0].classList.add('active');
        tabBtns[1].classList.remove('active');
    } else {
        textTab.style.display = 'none';
        imageTab.style.display = 'block';
        tabBtns[0].classList.remove('active');
        tabBtns[1].classList.add('active');
    }
}

// Upload area click
uploadArea.addEventListener('click', () => {
    imageInput.click();
});

// Drag and drop
uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.style.background = '#e8f1ff';
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.style.background = '#f8f9ff';
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.style.background = '#f8f9ff';
    const file = e.dataTransfer.files[0];
    handleFileUpload(file);
});

// File input change
imageInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    handleFileUpload(file);
});

// Handle file upload
function handleFileUpload(file) {
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
        previewImg.src = e.target.result;
        imagePreview.style.display = 'block';
        uploadArea.style.display = 'none';
        scanImageBtn.style.display = 'block';
    };
    reader.readAsDataURL(file);
}

// Clear image
function clearImage() {
    imagePreview.style.display = 'none';
    uploadArea.style.display = 'block';
    scanImageBtn.style.display = 'none';
    ocrStatus.style.display = 'none';
    imageInput.value = '';
}

// Scan image button
scanImageBtn.addEventListener('click', async () => {
    ocrStatus.style.display = 'block';
    ocrStatus.textContent = '🔍 Scanning image with OCR... This may take 10-15 seconds.';
    scanImageBtn.disabled = true;
    
    try {
        const result = await Tesseract.recognize(
            previewImg.src,
            'eng',
            {
                logger: (m) => {
                    if (m.status === 'recognizing text') {
                        const percent = Math.round(m.progress * 100);
                        ocrStatus.textContent = `🔍 Extracting text... ${percent}%`;
                    }
                }
            }
        );
        
        const extractedText = result.data.text;
        ocrStatus.textContent = '✅ Text extracted successfully!';
        
        // Analyze extracted text
        setTimeout(() => {
            messageInput.value = extractedText;
            switchTab('text');
            analyzeMessage();
        }, 1000);
        
    } catch (error) {
        ocrStatus.textContent = '❌ Error scanning image. Please try again.';
        console.error(error);
    } finally {
        scanImageBtn.disabled = false;
    }
});

// -------------------------------
// MAIN ANALYZE BUTTON
// -------------------------------
analyzeBtn.addEventListener("click", analyzeMessage);

function analyzeMessage() {
    const message = messageInput.value.trim();

    if (message === "") {
        alert("Please paste a medical message to analyze.");
        return;
    }

    const analysis = performAnalysis(message);
    const result = getRiskResult(analysis.score);
    const scamType = detectScamType(message.toLowerCase());

    // Store for PDF export
    currentAnalysis = {
        message: message,
        level: result.level,
        confidence: result.confidence,
        scamType: scamType,
        reasons: analysis.reasons,
        advice: result.advice,
        timestamp: new Date().toLocaleString()
    };

    // SHOW RESULT
    resultDiv.style.display = "block";
    resultDiv.className = `result ${result.className}`;

    resultDiv.innerHTML = `
        <strong>${result.level}</strong><br>
        <strong>Confidence:</strong> ${result.confidence}%<br><br>

        <strong>Scam Type:</strong> ${scamType}<br><br>

        <strong>Why is this risky?</strong><br>
        ${analysis.reasons.length > 0 ? analysis.reasons.join("<br>") : "No risky patterns detected."}
        <br><br>

        <strong>Safety Checklist:</strong>
        <ul>
            <li>❌ Do not click unknown links</li>
            <li>❌ Never share OTP, Aadhaar, or insurance numbers</li>
            <li>✅ Verify directly with hospital or insurer</li>
        </ul>

        <strong>Advice:</strong><br>
        ${result.advice}
    `;

    // SHOW AND ANIMATE RISK METER
    riskMeter.style.display = "block";
    riskFill.style.width = "0%";
    setTimeout(() => {
        riskFill.style.width = result.confidence + "%";
    }, 100);

    // Update statistics
    updateStats(result.className);

    // Show export button
    exportSection.style.display = "block";

    // Show awareness tools if risky
    if (analysis.score >= 2) {
        awarenessSection.style.display = "block";
    } else {
        awarenessSection.style.display = "none";
    }
}

// -------------------------------
// AI ANALYSIS FUNCTION
// -------------------------------
function performAnalysis(message) {
    let score = 0;
    let reasons = [];

    const text = message.toLowerCase();

    highRiskKeywords.forEach(keyword => {
        if (text.includes(keyword)) {
            score += 2;
            reasons.push(`High-risk phrase detected: "${keyword}"`);
        }
    });

    mediumRiskKeywords.forEach(keyword => {
        if (text.includes(keyword)) {
            score += 1;
            reasons.push(`Suspicious phrase detected: "${keyword}"`);
        }
    });

    if (
        text.includes("policy") ||
        text.includes("insurance number") ||
        text.includes("aadhaar") ||
        text.includes("otp")
    ) {
        score += 2;
        reasons.push("Requests sensitive medical or identity information");
    }

    if (text.includes("http") || text.includes("www")) {
        score += 1;
        reasons.push("Contains a clickable link");
    }

    if (text.includes("bit.ly") || text.includes("tinyurl")) {
        score += 2;
        reasons.push("Uses shortened or masked links");
    }

    return { score, reasons };
}

// -------------------------------
// RISK CLASSIFICATION
// -------------------------------
function getRiskResult(score) {
    if (score >= 5) {
        return {
            level: "🚨 High Risk Medical Scam",
            className: "scam",
            confidence: Math.min(95, 70 + score * 5),
            advice: "Do NOT click any links or share details. Contact the hospital or insurer directly."
        };
    } else if (score >= 2) {
        return {
            level: "⚠️ Suspicious Message",
            className: "suspicious",
            confidence: 50 + score * 10,
            advice: "Be cautious. Verify the message source before taking action."
        };
    } else {
        return {
            level: "✅ Likely Safe",
            className: "safe",
            confidence: 90,
            advice: "No major scam indicators found, but stay alert."
        };
    }
}

// -------------------------------
// SCAM TYPE DETECTION
// -------------------------------
function detectScamType(text) {
    if (text.includes("insurance") || text.includes("claim")) {
        return "Fake Insurance Scam";
    }
    if (text.includes("appointment") || text.includes("hospital")) {
        return "Fake Hospital Message";
    }
    if (text.includes("donation") || text.includes("fund")) {
        return "Medical Donation Scam";
    }
    if (text.includes("report") || text.includes("lab")) {
        return "Fake Lab Report Scam";
    }
    return "Unknown Medical Scam Pattern";
}

// ================================
// NEW FEATURE 3: PDF EXPORT
// ================================

exportPdfBtn.addEventListener('click', () => {
    if (!currentAnalysis) {
        alert('No analysis to export!');
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    // Title
    doc.setFontSize(20);
    doc.setTextColor(10, 102, 194);
    doc.text('MedGuard AI - Analysis Report', 105, 20, { align: 'center' });

    // Timestamp
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Generated: ${currentAnalysis.timestamp}`, 105, 28, { align: 'center' });

    // Divider
    doc.setDrawColor(200);
    doc.line(20, 32, 190, 32);

    // Analysis Results
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.text('Risk Level:', 20, 45);
    doc.setFontSize(12);
    doc.text(currentAnalysis.level, 20, 52);

    doc.setFontSize(14);
    doc.text(`Confidence: ${currentAnalysis.confidence}%`, 20, 62);

    doc.text('Scam Type:', 20, 72);
    doc.setFontSize(12);
    doc.text(currentAnalysis.scamType, 20, 79);

    // Message analyzed
    doc.setFontSize(14);
    doc.text('Message Analyzed:', 20, 92);
    doc.setFontSize(10);
    const splitMessage = doc.splitTextToSize(currentAnalysis.message, 170);
    doc.text(splitMessage, 20, 99);

    // Reasons
    let yPos = 99 + (splitMessage.length * 5) + 10;
    doc.setFontSize(14);
    doc.text('Why is this risky?', 20, yPos);
    yPos += 7;
    doc.setFontSize(10);
    if (currentAnalysis.reasons.length > 0) {
        currentAnalysis.reasons.forEach((reason, index) => {
            const splitReason = doc.splitTextToSize(`• ${reason}`, 170);
            doc.text(splitReason, 20, yPos);
            yPos += splitReason.length * 5;
        });
    } else {
        doc.text('• No risky patterns detected.', 20, yPos);
        yPos += 5;
    }

    // Safety Advice
    yPos += 10;
    if (yPos > 250) {
        doc.addPage();
        yPos = 20;
    }
    doc.setFontSize(14);
    doc.text('Safety Recommendations:', 20, yPos);
    yPos += 7;
    doc.setFontSize(10);
    doc.text('• Do not click unknown links', 20, yPos);
    yPos += 5;
    doc.text('• Never share OTP, Aadhaar, or insurance numbers', 20, yPos);
    yPos += 5;
    doc.text('• Verify directly with hospital or insurer', 20, yPos);

    // Footer
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text('Generated by MedGuard AI - Healthcare Scam Detection System', 105, 285, { align: 'center' });

    // Save PDF
    doc.save(`MedGuard_Analysis_${Date.now()}.pdf`);
    
    alert('✅ PDF report downloaded successfully!');
});

// ================================
// AWARENESS CAMPAIGN FEATURES
// ================================

videoBtn.addEventListener("click", () => {
    awarenessOutput.innerText = `
🎥 30-Second Awareness Video Script:

"Healthcare scams are rising every day.
Scammers send fake insurance claims, lab reports, and donation requests.
Never click unknown links or share OTPs.
Always verify directly with hospitals or insurers.
Stay safe. Spread awareness with MedGuard AI."
`;
});

infographicBtn.addEventListener("click", () => {
    awarenessOutput.innerText = `
🖼 Infographic Content:

🚨 Common Healthcare Scams
• Fake insurance claim messages
• Unknown hospital appointment links
• Emergency medical donation requests
• Fake lab report downloads

🛡 How to Stay Safe
• Never share OTP or Aadhaar
• Avoid clicking unknown links
• Verify from official hospital numbers
`;
});

socialBtn.addEventListener("click", () => {
    awarenessOutput.innerText = `
📢 Social Media Awareness Post:

⚠️ Healthcare Scam Alert!
Fake insurance claims and hospital messages are increasing.
Never share OTP, Aadhaar, or insurance details.
Verify directly with hospitals or insurers.

#MedGuardAI #CyberSafety #HealthcareSecurity
`;
});

// Copy awareness content
function copyAwareness() {
    const text = awarenessOutput.innerText;
    navigator.clipboard.writeText(text);
    alert("Awareness content copied!");
}
// ================================
// UI ENHANCEMENT: Animated Counters
// ================================

function animateCounter(element, start, end, duration = 800) {
    let startTime = null;

    function update(timestamp) {
        if (!startTime) startTime = timestamp;
        const progress = Math.min((timestamp - startTime) / duration, 1);
        const value = Math.floor(progress * (end - start) + start);
        element.textContent = value;

        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }

    requestAnimationFrame(update);
}

// Override stat update visually (SAFE)
const originalUpdateStats = updateStats;
updateStats = function (type) {
    const prev = { ...stats };
    originalUpdateStats(type);

    animateCounter(document.getElementById('totalScans'), prev.total, stats.total);
    animateCounter(document.getElementById('scamsDetected'), prev.scams, stats.scams);
    animateCounter(document.getElementById('suspiciousCount'), prev.suspicious, stats.suspicious);
    animateCounter(document.getElementById('safeCount'), prev.safe, stats.safe);
};
// ================================
// UI ENHANCEMENT: AI Processing Effect
// ================================

const originalAnalyzeMessage = analyzeMessage;

analyzeMessage = function () {
    analyzeBtn.disabled = true;
    analyzeBtn.textContent = "🧠 AI Analyzing...";

    setTimeout(() => {
        originalAnalyzeMessage();
        analyzeBtn.textContent = "Analyze Message";
        analyzeBtn.disabled = false;
    }, 900);
};
// ================================
// UI ENHANCEMENT: Auto Scroll
// ================================

const observer = new MutationObserver(() => {
    if (resultDiv.style.display === "block") {
        resultDiv.scrollIntoView({ behavior: "smooth", block: "center" });
    }
});

observer.observe(resultDiv, { attributes: true, attributeFilter: ['style'] });
// ================================
// UI ENHANCEMENT: Risk Meter Color Sync
// ================================

const originalGetRiskResult = getRiskResult;

getRiskResult = function (score) {
    const result = originalGetRiskResult(score);

    if (result.className === "scam") {
        riskFill.style.background = "linear-gradient(90deg, #dc2626, #b91c1c)";
    } else if (result.className === "suspicious") {
        riskFill.style.background = "linear-gradient(90deg, #facc15, #f59e0b)";
    } else {
        riskFill.style.background = "linear-gradient(90deg, #16a34a, #22c55e)";
    }

    return result;
};
// ================================
// UI ENHANCEMENT: Chart Pulse
// ================================

const originalChartUpdate = Chart.prototype.update;

Chart.prototype.update = function () {
    const canvas = this.canvas;
    canvas.style.transform = "scale(1.03)";
    setTimeout(() => canvas.style.transform = "scale(1)", 250);
    originalChartUpdate.call(this);
};
// ================================
// UI ENHANCEMENT: Awareness Focus
// ================================

[videoBtn, infographicBtn, socialBtn].forEach(btn => {
    btn.addEventListener("click", () => {
        awarenessOutput.scrollIntoView({ behavior: "smooth", block: "center" });
    });
});
