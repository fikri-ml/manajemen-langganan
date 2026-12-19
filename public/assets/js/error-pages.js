// ===== Modal Controls =====
function openDonateModal() {
    const modal = document.getElementById('donate-modal');
    if (modal) modal.classList.add('open');
}

function closeDonateModal() {
    const modal = document.getElementById('donate-modal');
    if (modal) modal.classList.remove('open');
}

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeDonateModal();
});

// ===== Nominal Chip Selection =====
function setAmount(value, btn) {
    const amountInput = document.getElementById('modal-amount');
    if (amountInput) amountInput.value = value;
    document.querySelectorAll('.chip').forEach((c) => c.classList.remove('active'));
    if (btn) btn.classList.add('active');
}

// ===== Form Submission Simulation =====
function handleDonationSubmit(e) {
    e.preventDefault();
    closeDonateModal();
    showToast('Terima kasih! Simulasi donasi berhasil dikirim. Kebaikan Anda membuka harapan baru.');
    triggerPlantBloom();
}

// ===== Toast Notification =====
let toastTimer;
function showToast(message) {
    const toast = document.getElementById('toast-message');
    const toastText = document.getElementById('toast-text');
    if (toast && toastText) {
        toastText.innerText = message;
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('show'), 4000);
    }
}

// ===== Interactive Plant Animation =====
function triggerPlantBloom() {
    const leafLeft = document.getElementById('leaf-left');
    const leafRight = document.getElementById('leaf-right');
    const flowerHeart = document.getElementById('flower-heart');

    if (flowerHeart && leafLeft && leafRight) {
        flowerHeart.style.transform = 'scale(1.35) translateY(-4px)';
        leafLeft.style.transform = 'scale(1.25) rotate(-10deg)';
        leafRight.style.transform = 'scale(1.25) rotate(10deg)';
        setTimeout(() => {
            flowerHeart.style.transform = '';
            leafLeft.style.transform = '';
            leafRight.style.transform = '';
        }, 900);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const plantIllustration = document.getElementById('interactive-illustration');
    const rainDrops = document.getElementById('rain-drops');

    if (plantIllustration) {
        plantIllustration.addEventListener('click', () => {
            if (rainDrops) rainDrops.style.opacity = '1';
            triggerPlantBloom();
            setTimeout(() => {
                if (rainDrops) rainDrops.style.opacity = '0';
            }, 1100);
            showToast('Anda menyiram benih harapan! Setiap kebaikan menumbuhkan kehidupan.');
        });
    }
});
