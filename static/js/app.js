let slides = [];
let currentSlide = 0;

async function generatePresentation() {
    const topic = document.getElementById('topic').value.trim();
    const numSlides = parseInt(document.getElementById('slides').value);
    
    if (!topic) {
        showError('Пожалуйста, введите тему презентации');
        return;
    }
    
    // Показываем индикатор загрузки
    document.getElementById('loading').classList.remove('hidden');
    document.getElementById('error').classList.add('hidden');
    document.getElementById('presentation').classList.add('hidden');
    document.getElementById('generateBtn').disabled = true;
    
    try {
        const response = await fetch('/generate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                topic: topic,
                slides: numSlides
            })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            slides = data.slides;
            showPresentation();
        } else {
            showError(data.error || 'Ошибка генерации презентации');
        }
    } catch (error) {
        showError('Ошибка подключения к серверу. Убедитесь, что приложение запущено.');
        console.error('Error:', error);
    } finally {
        document.getElementById('loading').classList.add('hidden');
        document.getElementById('generateBtn').disabled = false;
    }
}

function showPresentation() {
    const wrapper = document.getElementById('slidesWrapper');
    wrapper.innerHTML = '';
    
    slides.forEach((slide, index) => {
        const slideElement = createSlideElement(slide, index);
        wrapper.appendChild(slideElement);
    });
    
    currentSlide = 0;
    updateSlidePosition();
    updateControls();
    
    document.getElementById('presentation').classList.remove('hidden');
    document.getElementById('slideCounter').textContent = `1 / ${slides.length}`;
}

function createSlideElement(slide, index) {
    const div = document.createElement('div');
    div.className = `slide ${index === 0 ? 'active' : ''}`;
    div.innerHTML = `
        <div class="slide-content">
            <h2 class="slide-title">${slide.title}</h2>
            <ul class="slide-list">
                ${slide.content.map(item => `<li>${item}</li>`).join('')}
            </ul>
        </div>
    `;
    return div;
}

function updateSlidePosition() {
    const wrapper = document.getElementById('slidesWrapper');
    const slideElements = wrapper.querySelectorAll('.slide');
    
    slideElements.forEach((slide, index) => {
        slide.classList.remove('active', 'previous');
        
        if (index === currentSlide) {
            slide.classList.add('active');
        } else if (index < currentSlide) {
            slide.classList.add('previous');
        }
    });
    
    document.getElementById('slideCounter').textContent = 
        `${currentSlide + 1} / ${slides.length}`;
}

function updateControls() {
    const prevButtons = [document.getElementById('prevBtn'), document.getElementById('prevBtnBottom')];
    const nextButtons = [document.getElementById('nextBtn'), document.getElementById('nextBtnBottom')];
    
    prevButtons.forEach(btn => {
        if (btn) btn.disabled = currentSlide === 0;
    });
    
    nextButtons.forEach(btn => {
        if (btn) btn.disabled = currentSlide === slides.length - 1;
    });
}

function nextSlide() {
    if (currentSlide < slides.length - 1) {
        currentSlide++;
        updateSlidePosition();
        updateControls();
    }
}

function previousSlide() {
    if (currentSlide > 0) {
        currentSlide--;
        updateSlidePosition();
        updateControls();
    }
}

function toggleFullscreen() {
    const presentation = document.getElementById('presentation');
    
    if (!document.fullscreenElement) {
        presentation.requestFullscreen().catch(err => {
            console.error('Error attempting to enable fullscreen:', err);
        });
    } else {
        document.exitFullscreen();
    }
}

async function exportPDF() {
    if (slides.length === 0) {
        showError('Нет презентации для экспорта');
        return;
    }
    
    try {
        const response = await fetch('/export-pdf', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ slides: slides })
        });
        
        if (response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'presentation.pdf';
            a.click();
            window.URL.revokeObjectURL(url);
        } else {
            showError('Ошибка экспорта PDF');
        }
    } catch (error) {
        showError('Ошибка при экспорте PDF');
        console.error('Error:', error);
    }
}

function showError(message) {
    const errorDiv = document.getElementById('error');
    errorDiv.textContent = message;
    errorDiv.classList.remove('hidden');
}

// Управление с клавиатуры
document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === ' ') {
        nextSlide();
    } else if (e.key === 'ArrowLeft') {
        previousSlide();
    } else if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
    }
});
