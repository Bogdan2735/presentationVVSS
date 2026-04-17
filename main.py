from flask import Flask, render_template, request, jsonify
import requests
import json

app = Flask(__name__)

OLLAMA_API_URL = "http://localhost:11434/api/generate"
DEFAULT_MODEL = "llama3.2"

def generate_content(topic, num_slides):
    """Генерирует содержание презентации через локальную ИИ модель"""
    
    prompt = f"""Создай структуру презентации на тему "{topic}" из {num_slides} слайдов.
    
Верни ответ ТОЛЬКО в формате JSON массива, где каждый элемент содержит:
- "title": заголовок слайда
- "content": краткое содержание (3-5 пунктов)
- "image_prompt": описание для генерации изображения (на английском)

Пример формата:
[
  {{
    "title": "Введение",
    "content": ["Пункт 1", "Пункт 2", "Пункт 3"],
    "image_prompt": "professional business presentation background"
  }}
]

Не добавляй никакого текста до или после JSON!"""

    try:
        response = requests.post(
            OLLAMA_API_URL,
            json={
                "model": DEFAULT_MODEL,
                "prompt": prompt,
                "stream": False
            },
            timeout=120
        )
        
        if response.status_code == 200:
            result = response.json()
            content = result.get('response', '')
            
            # Извлекаем JSON из ответа
            start_idx = content.find('[')
            end_idx = content.rfind(']') + 1
            
            if start_idx != -1 and end_idx > start_idx:
                json_str = content[start_idx:end_idx]
                slides_data = json.loads(json_str)
                return slides_data
            else:
                # Если не нашли JSON, пробуем распарсить как есть
                slides_data = json.loads(content)
                return slides_data
        else:
            return None
            
    except Exception as e:
        print(f"Ошибка генерации: {e}")
        return None

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/generate', methods=['POST'])
def generate():
    data = request.json
    topic = data.get('topic', '')
    num_slides = int(data.get('slides', 5))
    
    if not topic:
        return jsonify({'error': 'Введите тему презентации'}), 400
    
    slides = generate_content(topic, num_slides)
    
    if slides:
        return jsonify({'slides': slides})
    else:
        return jsonify({'error': 'Не удалось сгенерировать презентацию. Убедитесь, что Ollama запущена и модель загружена.'}), 500

@app.route('/export-pdf', methods=['POST'])
def export_pdf():
    """Экспорт презентации в PDF (опционально)"""
    from weasyprint import HTML
    
    data = request.json
    slides = data.get('slides', [])
    
    # Генерируем HTML для PDF
    html_content = generate_pdf_html(slides)
    
    # Конвертируем в PDF
    pdf = HTML(string=html_content).write_pdf()
    
    from flask import Response
    return Response(pdf, mimetype='application/pdf')

def generate_pdf_html(slides):
    """Генерирует HTML для PDF экспорта"""
    html = """
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <style>
            @page { size: A4 landscape; margin: 2cm; }
            body { font-family: Arial, sans-serif; }
            .slide { page-break-after: always; padding: 40px; }
            .slide-title { font-size: 32px; color: #667eea; margin-bottom: 30px; }
            .slide-list { list-style-type: disc; margin-left: 30px; }
            .slide-list li { margin: 15px 0; font-size: 18px; line-height: 1.5; }
        </style>
    </head>
    <body>
    """
    
    for slide in slides:
        html += f"""
        <div class="slide">
            <h1 class="slide-title">{slide['title']}</h1>
            <ul class="slide-list">
        """
        for item in slide['content']:
            html += f"<li>{item}</li>"
        
        html += """
            </ul>
        </div>
        """
    
    html += "</body></html>"
    return html

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=8000)
