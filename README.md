<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Тренажер английского</title>
    <style>
        body { font-family: Arial, sans-serif; text-align: center; padding: 20px; background: #f0f4f8; margin: 0; }
        .container { max-width: 500px; margin: 0 auto; background: white; padding: 30px; border-radius: 15px; box-shadow: 0 4px 10px rgba(0,0,0,0.1); }
        h2 { color: #333; margin-top: 0; }
        button { padding: 15px 30px; font-size: 18px; margin: 10px 0; border: none; border-radius: 8px; cursor: pointer; transition: 0.3s; width: 100%; max-width: 300px; display: block; margin-left: auto; margin-right: auto; }
        .btn-start { background: #4CAF50; color: white; }
        .btn-start.recording { background: #f44336; }
        .btn-translate { background: #2196F3; color: white; }
        .btn-translate:disabled { background: #ccc; cursor: not-allowed; }
        #output { margin-top: 20px; padding: 15px; background: #e8f5e9; border-radius: 8px; min-height: 50px; font-size: 18px; display: flex; align-items: center; justify-content: center; }
        #status { color: #666; margin-top: 10px; font-style: italic; font-size: 14px; }
    </style>
</head>
<body>
    <div class="container">
        <h2>🎓 Тренажер английского</h2>
        
        <button class="btn-start" id="startBtn" onclick="startListening()">🎤 Старт</button>
        <button class="btn-translate" id="translateBtn" onclick="translateWord()" disabled>🔍 Перевод</button>
        
        <div id="output">Нажмите «Старт» и скажите слово</div>
        <div id="status"></div>
    </div>

    <script>
        let isRecording = false;
        let originalText = '';

        // Настройка распознавания речи
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        
        if (!SpeechRecognition) {
            document.getElementById('output').innerText = "Ваш браузер не поддерживает распознавание речи. Используйте Chrome.";
            document.getElementById('startBtn').disabled = true;
        } else {
            const recognition = new SpeechRecognition();
            recognition.lang = 'en-US'; // Слушаем английский
            recognition.interimResults = false;
            recognition.maxAlternatives = 1;

            recognition.onstart = () => {
                isRecording = true;
                document.getElementById('startBtn').classList.add('recording');
                document.getElementById('startBtn').innerText = '⏹ Стоп';
                document.getElementById('status').innerText = 'Слушаю...';
                document.getElementById('translateBtn').disabled = true; // Сбрасываем кнопку перевода
            };

            recognition.onresult = (event) => {
                originalText = event.results[0][0].transcript;
                document.getElementById('output').innerText = 'Вы сказали: ' + originalText;
                document.getElementById('status').innerText = 'Теперь нажмите "Перевод"';
                
                // Включаем кнопку перевода!
                document.getElementById('translateBtn').disabled = false;
            };

            recognition.onerror = (event) => {
                document.getElementById('status').innerText = 'Ошибка микрофона: ' + event.error;
            };

            recognition.onend = () => {
                isRecording = false;
                document.getElementById('startBtn').classList.remove('recording');
                document.getElementById('startBtn').innerText = '🎤 Старт';
            };

            window.startListening = function() {
                if (isRecording) {
                    recognition.stop();
                } else {
                    recognition.start();
                }
            };
        }

        window.translateWord = async function() {
            if (!originalText) return;
            
            document.getElementById('status').innerText = 'Перевод...';
            document.getElementById('translateBtn').disabled = true;
            
            try {
                // Бесплатный API перевода
                const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(originalText)}&langpair=en|ru`;
                const response = await fetch(url);
                const data = await response.json();
                
                if (data.responseData && data.responseData.translatedText) {
                    const translatedText = data.responseData.translatedText;
                    document.getElementById('output').innerText = `${originalText} → ${translatedText}`;
                    
                    // Озвучка перевода
                    const utterance = new SpeechSynthesisUtterance(translatedText);
                    utterance.lang = 'ru-RU';
                    window.speechSynthesis.speak(utterance);
                    
                    document.getElementById('status').innerText = 'Готово!';
                } else {
                    throw new Error('Нет перевода');
                }
            } catch (error) {
                document.getElementById('status').innerText = 'Ошибка перевода. Проверьте интернет.';
            } finally {
                document.getElementById('translateBtn').disabled = false;
            }
        };
    </script>
</body>
</html>
