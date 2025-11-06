"""
Run this file on Google Colab to launch BrailleSpeech in a separate tab.

Instructions:
1. Upload this entire 'braille' folder to Google Colab
2. Run this script: !python run_colab.py
3. Click on the generated public URL
4. The web app will open in a new browser tab!
"""

import os
import sys

# Install dependencies
print("📦 Installing dependencies...")
os.system("pip install flask opencv-python-headless numpy imutils pillow flask-cloudflared -q")

# Create the complete app.py with cloudflared support
print("🔧 Setting up Flask application...")

app_code = """from flask import Flask, render_template, request, jsonify
import base64
import io
import numpy as np
import cv2
import imutils
from PIL import Image
from collections import Counter
import re
import warnings
warnings.filterwarnings("ignore")

app = Flask(__name__)

def process_image(image_data, iter_val=0, width=1500):
    try:
        image_bytes = base64.b64decode(image_data.split(',')[1])
        image = np.array(Image.open(io.BytesIO(image_bytes)))
        
        if len(image.shape) == 3 and image.shape[2] == 3:
            image = cv2.cvtColor(image, cv2.COLOR_RGB2BGR)
        
        if width:
            image = imutils.resize(image, width)
        
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        edged = cv2.Canny(blurred, 75, 200)
        
        ctrs = cv2.findContours(edged.copy(), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        ctrs = imutils.grab_contours(ctrs)
        
        thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV | cv2.THRESH_OTSU)[1]
        kernel = np.ones((5,5), np.uint8)
        thresh = cv2.erode(thresh, kernel, iterations=iter_val)
        thresh = cv2.dilate(thresh, kernel, iterations=iter_val)
        
        ctrs = cv2.findContours(thresh.copy(), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        ctrs = imutils.grab_contours(ctrs)
        
        if len(ctrs) == 0:
            return None, "No Braille text detected in image."
        
        boundingBoxes = [list(cv2.boundingRect(c)) for c in ctrs]
        c = Counter([i[2] for i in boundingBoxes])
        mode = c.most_common(1)[0][0]
        if mode > 1:
            diam = mode
        else:
            if len(c.most_common(2)) > 1:
                diam = c.most_common(2)[1][0]
            else:
                return None, "Unable to detect Braille dots."
        
        questionCtrs = []
        for c in ctrs:
            (x, y, w, h) = cv2.boundingRect(c)
            ar = w / float(h)
            if diam*0.8 <= w <= diam*1.2 and 0.8 <= ar <= 1.2:
                questionCtrs.append(c)
        
        if len(questionCtrs) == 0:
            return None, "No Braille dots detected."
        
        BB = [list(cv2.boundingRect(c)) for c in questionCtrs]
        tol = 0.7*diam
        
        def sort_coord(i):
            S = sorted(BB, key=lambda x: x[i])
            s = [b[i] for b in S]
            m = s[0]
            for b in S:
                if m - tol < b[i] < m or m < b[i] < m + tol:
                    b[i] = m
                elif b[i] > m + diam:
                    for e in s[s.index(m):]:
                        if e > m + diam:
                            m = e
                            break
            return sorted(set(s))
        
        xs = sort_coord(0)
        ys = sort_coord(1)
        
        (questionCtrs, BB) = zip(*sorted(zip(questionCtrs, BB), key=lambda b: b[1][1]*len(image) + b[1][0]))
        boundingBoxes = BB
        
        def spacing(x):
            space = []
            coor = [b[x] for b in boundingBoxes]
            for i in range(len(coor)-1):
                c = coor[i+1] - coor[i]
                if c > diam//2: 
                    space.append(c)
            return sorted(list(set(space)))
        
        spacingX = spacing(0)
        spacingY = spacing(1)
        
        if len(spacingX) == 0:
            return None, "Unable to detect letter spacing."
        
        d1 = spacingX[0]
        d2 = 0
        d3 = 0
        
        for x in spacingX:
            if d2 == 0 and x > d1*1.3:
                d2 = x
            if d2 > 0 and x > d2*1.3:
                d3 = x
                break
        
        if d2 == 0:
            d2 = d1 * 2
        
        linesV = []
        prev = 0
        linesV.append(min(xs) - (d2 - diam)/2)
        
        for i in range(1, len(xs)):
            diff = xs[i] - xs[i-1]
            if i == 1 and d2*0.9 < diff:
                linesV.append(min(xs) - d2 - diam/2)
                prev = 1
            if d1*0.8 < diff < d1*1.2:
                linesV.append(xs[i-1] + diam + (d1 - diam)/2)
                prev = 1
            elif d2*0.8 < diff < d2*1.1:
                linesV.append(xs[i-1] + diam + (d2 - diam)/2)
                prev = 0
            elif d3 and d3*0.9 < diff < d3*1.1:
                if prev == 1:
                    linesV.append(xs[i-1] + diam + (d2 - diam)/2)
                    linesV.append(xs[i-1] + d2 + diam + (d1 - diam)/2)
                else:
                    linesV.append(xs[i-1] + diam + (d1 - diam)/2)
                    linesV.append(xs[i-1] + d1 + diam + (d2 - diam)/2)
            elif d3 and d3*1.1 < diff:
                if prev == 1:
                    linesV.append(xs[i-1] + diam + (d2 - diam)/2)
                    linesV.append(xs[i-1] + d2 + diam + (d1 - diam)/2)
                    linesV.append(xs[i-1] + d3 + diam + (d2 - diam)/2)
                    prev = 0
                else:
                    linesV.append(xs[i-1] + diam + (d1 - diam)/2)
                    linesV.append(xs[i-1] + d1 + diam + (d2 - diam)/2)
                    linesV.append(xs[i-1] + d1 + d2 + diam + (d1 - diam)/2)
                    linesV.append(xs[i-1] + d1 + d3 + diam + (d2 - diam)/2)
                    prev = 1
        
        linesV.append(max(xs) + diam*1.5)
        if len(linesV)%2 == 0:
            linesV.append(max(xs) + d2 + diam)
        
        Bxs = list(boundingBoxes)
        Bxs.append((100000, 0))
        
        dots = [[]]
        minYD = diam * 1.5
        for y in sorted(list(set(spacingY))):
            if y > 1.3*diam:
                minYD = y*1.5
                break
        
        for b in range(len(Bxs)-1):
            if Bxs[b][0] < Bxs[b+1][0]:
                dots[-1].append(Bxs[b][0])
            else:
                if abs(Bxs[b+1][1] - Bxs[b][1]) < minYD:
                    dots[-1].append(Bxs[b][0])
                    dots.append([])
                else:
                    dots[-1].append(Bxs[b][0])
                    dots.append([])
                    if len(dots)%3 == 0 and not dots[-1]:
                        dots.append([])
        
        letters = []
        
        for r in range(len(dots)):
            if not dots[r]:
                letters.append([0 for _ in range(len(linesV)-1)])
                continue
            else:
                letters.append([])
                c = 0
                i = 0
                while i < len(linesV)-1:
                    if c < len(dots[r]):
                        if linesV[i] < dots[r][c] < linesV[i+1]:
                            letters[-1].append(1)
                            c += 1
                        else:
                            letters[-1].append(0)
                    else:
                        letters[-1].append(0)
                    i += 1
        
        alpha = {'a': '1', 'b': '13', 'c': '12', 'd': '124', 'e': '14', 'f': '123',
                 'g': '1234', 'h': '134', 'i': '23', 'j': '234', 'k': '15',
                 'l': '135', 'm': '125', 'n': '1245', 'o': '145', 'p': '1235',
                 'q': '12345', 'r': '1345', 's': '235', 't': '2345', 'u': '156',
                 'v': '1356', 'w': '2346', 'x': '1256', 'y': '12456', 'z': '1456',
                 '#': '2456', '^': '6', ',': '3', '.': '346', '"': '356',
                 ':': '34', "'": '5'}
        
        nums = {'a': '1', 'b': '2', 'c': '3', 'd': '4', 'e': '5', 'f': '6', 'g': '7', 'h': '8', 'i': '9', 'j': '0'}
        
        braille = {v: k for k, v in alpha.items()}
        
        letters = np.array([np.array(l) for l in letters])
        
        ans = ''
        
        for r in range(0, len(letters), 3):
            for c in range(0, len(letters[0]), 2):
                f = letters[r:r+3,c:c+2].flatten()
                f = ''.join([str(i + 1) for i,d in enumerate(f) if d == 1])
                if f == '6': 
                    f = '26'
                if not f:
                    if ans and ans[-1] != ' ': 
                        ans += ' '
                elif f in braille.keys():
                    ans += braille[f]
                else:
                    ans += '?'
            if ans and ans[-1] != ' ': 
                ans += ' '
        
        def replace_nums(m):
            return nums.get(m.group('key'), m.group(0))
        ans = re.sub('#(?P<key>[a-zA-Z])', replace_nums, ans)
        
        def capitalize(m):
            return m.group(0).upper()[1]
        ans = re.sub('\\^(?P<key>[a-zA-Z])', capitalize, ans)
        
        return ans.strip(), None
    except Exception as e:
        return None, f"Error processing image: {str(e)}"

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/scan', methods=['POST'])
def scan():
    try:
        data = request.json
        image_data = data.get('image')
        
        if not image_data:
            return jsonify({'success': False, 'error': 'No image provided'})
        
        result, error = process_image(image_data)
        
        if error:
            return jsonify({'success': False, 'error': error})
        
        return jsonify({'success': True, 'text': result})
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

if __name__ == '__main__':
    from flask_cloudflared import run_with_cloudflared
    run_with_cloudflared(app)
    print("\\n🚀 BrailleSpeech is running!")
    print("📱 Click the public URL above to open in a new tab!")
    app.run()
"""

with open('app_colab.py', 'w') as f:
    f.write(app_code)

print("✅ Setup complete!")
print("\n🌐 Starting web server...")
print("⏳ Please wait for the public URL to appear...\n")

# Run the app
os.system("python app_colab.py")
