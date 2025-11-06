# BrailleSpeech - Braille to Speech Converter

An aesthetic web application that converts Braille images to text and provides text-to-speech functionality.

🌐 **Live Demo**: [https://braille-to-speach.onrender.com](https://braille-to-speach.onrender.com)

## Features

- 🔍 **Scan Braille Images**: Upload images containing Braille text and convert them to readable text
- 🎹 **Virtual Braille Keyboard**: Type Braille characters using an interactive keyboard
- 🔊 **Text-to-Speech**: Convert Braille text to spoken words
- 🎨 **Futuristic UI**: Beautiful gradient design with smooth animations

## Installation

1. Install Python dependencies:
```bash
pip install -r requirements.txt
```

## Running the Application

### Local Development

Run the Flask application:
```bash
python app.py
```

Then open your browser and navigate to `http://localhost:5000`

### Running on Google Colab

To run this web app in a separate tab on Google Colab, use the following code in a Colab notebook:

```python
# Install dependencies
!pip install flask opencv-python numpy imutils pillow flask-ngrok pyngrok

# Clone or upload your app files
# Then run with ngrok for public URL

from pyngrok import ngrok
import threading
from app import app

# Start ngrok tunnel
public_url = ngrok.connect(5000)
print(f"Public URL: {public_url}")

# Run Flask app in a thread
threading.Thread(target=app.run, kwargs={'port': 5000}).start()
```

Alternatively, use `flask_cloudflared`:

```python
!pip install flask-cloudflared

# In your app.py, add:
from flask_cloudflared import run_with_cloudflared

run_with_cloudflared(app)
app.run()
```

## Usage

1. **Upload an Image**: Click "Choose File" to select a Braille image
2. **Scan**: Click "Scan Image" to process the image
3. **Review**: The detected text will appear in the text area
4. **Speak**: Click "Speak" to hear the text
5. **Type Manually**: Use the virtual Braille keyboard or type directly

## Project Structure

```
braille/
├── app.py              # Flask backend
├── templates/
│   └── index.html     # HTML template
├── static/
│   ├── style.css      # Styling
│   └── script.js      # Frontend JavaScript
├── requirements.txt   # Python dependencies
└── README.md         # Documentation
```

## Technologies Used

- **Backend**: Flask, OpenCV, NumPy
- **Frontend**: HTML5, CSS3, JavaScript
- **Image Processing**: OpenCV, imutils
- **Speech**: Web Speech API

## License

MIT License
